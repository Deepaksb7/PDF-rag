import { Worker } from 'bullmq';
import { QdrantVectorStore } from "@langchain/qdrant";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf"
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import dotenv from "dotenv"

dotenv.config()


const worker = new Worker('file-upload-queue', async job => {
  console.log("Job:", job.data)
  const data = JSON.parse(job.data)

  const loader = new PDFLoader(data.path)

  const docs = await loader.load()

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 0,
  });
  const allSplits = await splitter.splitDocuments(docs);

  const embeddings = new GoogleGenerativeAIEmbeddings({
    apiKey: process.env.GEMINI_API_KEY || "", 
    model: "text-embedding-004", 
  });


  const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
    url: "http://localhost:6333",
    collectionName: "langchainjs-testing",
  });

  await vectorStore.addDocuments(allSplits);

}, {
  concurrency: 100, connection: {
    host: "localhost",
    port: 6379,
  }
});