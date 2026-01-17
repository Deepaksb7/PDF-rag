import { Worker } from 'bullmq';
import { VertexAIEmbeddings } from "@langchain/google-vertexai";
import { QdrantVectorStore } from "@langchain/qdrant";
import { Document } from '@langchain/core/documents';

const worker = new Worker('file-upload-queue', async job => {
  console.log("Job:", job.data)
  const data = JSON.parse(job.data)
}, { concurrency: 100 , connection:{
    host:"localhost",
    port: 6379,
}});