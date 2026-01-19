import express from 'express';
import cors from "cors"
import multer from "multer"
import { Queue } from "bullmq";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { QdrantVectorStore } from "@langchain/qdrant";
import { GoogleGenAI } from '@google/genai'
import dotenv from "dotenv"

dotenv.config()

const client = new GoogleGenAI({
  apiKey:process.env.GEMINI_API_KEY || "",
});

const queue = new Queue("file-upload-queue", {
  connection: {
    host: "localhost",
    port: 6379,
  }
});

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, `${uniqueSuffix}-${file.originalname}`)
  }
})

const upload = multer({ storage: storage })

const app = express();
app.use(cors())

app.get("/", (req, res) => {
  return res.json({ status: "All Good" })
})

app.post("/upload/pdf", upload.single("pdf"), async (req, res) => {
  await queue.add("file-ready", JSON.stringify({
    filename: req.file.originalname,
    destination: req.file.destination,
    path: req.file.path
  }))
  return res.json({ message: "Uploaded" })
})

app.get("/chat", async (req, res) => {
  const userQuery = req.query.message

  const embeddings = new GoogleGenerativeAIEmbeddings({
    apiKey:process.env.GEMINI_API_KEY || "",
    model: "text-embedding-004", 
  });

  const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
    url: "http://localhost:6333",
    collectionName: "langchainjs-testing",
  });

  const ret = vectorStore.asRetriever({
    k: 2
  })
  const result = await ret.invoke(userQuery)

  const SYSTEM_PROMPT = `
    You are helpfull Ai Assistant who answers the user query based on the available context from the pdf file.
    Context:
    ${JSON.stringify(result)
    }
  `

  function extractText(result) {
  if (result?.response?.text) {
    return result.response.text();
  }

  if (result?.candidates?.length) {
    return result.candidates[0].content.parts
      .map(p => p.text || "")
      .join("");
  }

  return "";
}

  const chatResult = await client.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `${SYSTEM_PROMPT}\n\nUser question: ${userQuery}`
          }
        ]
      }
    ]
  });

  // const answer = chatResult.response.text();
  const answer = extractText(chatResult);

  return res.json({
    message: answer,
    docs: result
  })
})

app.listen(8000, () => console.log(`Server starts at PORT ${8000}`));




