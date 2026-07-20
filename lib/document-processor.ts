import { RecursiveCharacterTextSplitter, MarkdownTextSplitter } from "@langchain/textsplitters";
import { OpenAIEmbeddings } from "@langchain/openai";
import { Document } from "@langchain/core/documents";
import { CSVLoader } from "@langchain/community/document_loaders/fs/csv";
import OSS from "ali-oss";
import prisma from "@/lib/prisma";
import { processPdf } from '@firecrawl/pdf-inspector';
import { PDFParse } from "pdf-parse";


async function parsePDF(buffer: Buffer): Promise<string> {
    const uint8Array = new Uint8Array(buffer);
   const res = processPdf(buffer);
   if(res.pdfType === 'TextBased') {
    const parser = new PDFParse({ data: uint8Array });
    const result = await parser.getText();
     await parser.destroy();
    return result.text;
   }
   if(["ImageBased", "Scanned"].includes(res.pdfType)) {
    throw new Error('暂不支持OCR识别');
   }
   throw new Error(`Unsupported PDF type: ${res.pdfType}`);
}

const ossClient = new OSS({
    region: process.env.ALIYUN_OSS_REGION!,
    accessKeyId: process.env.ALIYUN_OSS_ACCESS_KEY_ID!,
    accessKeySecret: process.env.ALIYUN_OSS_ACCESS_KEY_SECRET!,
    bucket: process.env.ALIYUN_OSS_BUCKET!,
});

type ProcessOptions = {
    documentId: string;
    storageKey: string;
    kbId: string;
    fileName: string;
    fileType: string;
    onProgress?: (progress: number) => Promise<void>;
};

export async function processDocument(options: ProcessOptions) {
    const { documentId, storageKey, kbId, fileName, fileType, onProgress } = options;
    await onProgress?.(5);
    const response = await ossClient.get(storageKey);
    const fileBuffer = Buffer.from(response.content as any);
    await onProgress?.(15);
    let text: string;
    const ext = fileType.toLowerCase();
    switch (ext) {
        case "pdf": text = await parsePDF(fileBuffer); break;
        case "txt": case "md": case "js": case "ts": case "py": case "java":
            text = fileBuffer.toString("utf-8"); break;
        case "csv": text = await parseCSV(fileBuffer); break;
        default: throw new Error(`不支持的文件类型: ${ext}`);
    }
    await onProgress?.(25);
    console.log(text,'texttttttttttttttttttttttt');
    text = cleanText(text);
    await onProgress?.(35);
    const chunks = await splitText(text, ext, fileName);
    await onProgress?.(50);
    await embedAndStoreChunks(chunks, documentId, kbId, onProgress);
    await onProgress?.(100);
}

async function parseCSV(buffer: Buffer): Promise<string> {
    const loader = new CSVLoader(buffer.toString("utf-8"));
    const docs = await loader.load();
    return docs.map((d) => d.pageContent).join("\n");
}

function cleanText(text: string): string {
    return text.replace(/\n{3,}/g, "\n\n").replace(/\r\n/g, "\n").trim();
}

async function splitText(text: string, fileType: string, fileName: string): Promise<Document[]> {
    const baseMetadata = { source: fileName };
    if (fileType === "md") {
        const splitter = new MarkdownTextSplitter({ chunkSize: 1000, chunkOverlap: 100 });
        return splitter.createDocuments([text], [baseMetadata]);
    } else if (["js", "ts", "py", "java"].includes(fileType)) {
        const splitter = RecursiveCharacterTextSplitter.fromLanguage(fileType as any, {
            chunkSize: 500, chunkOverlap: 50,
        });
        return splitter.createDocuments([text], [baseMetadata]);
    } else {
        const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 500, chunkOverlap: 50 });
        return splitter.createDocuments([text], [baseMetadata]);
    }
}

async function embedAndStoreChunks(
    chunks: Document[], documentId: string, kbId: string,
    onProgress?: (progress: number) => Promise<void>
) {
    const embeddings = new OpenAIEmbeddings({
        model: "text-embedding-v4",
        apiKey: process.env.DASHSCOPE_API_KEY,
        configuration: {
            baseURL: "https://ws-mhwbpkea57unqj2h.cn-beijing.maas.aliyuncs.com/compatible-mode/v1",
        },
        dimensions: 1536,
    });
    const texts = chunks.map((chunk) => chunk.pageContent);
    const batchSize = 10;
    const allVectors: number[][] = [];
    for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts.slice(i, i + batchSize);
        const vectors = await embeddings.embedDocuments(batch);
        allVectors.push(...vectors);
        const currentProgress = 50 + Math.floor((i + batch.length) / texts.length * 40);
        await onProgress?.(currentProgress);
    }
    for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const vector = allVectors[i];
        const tokenCount = Math.ceil(chunk.pageContent.length / 4);
        const vectorStr = `[${vector.join(",")}]`;
        await prisma.$executeRaw`
      INSERT INTO "DocumentChunk" (id, "documentId", "kbId", index, content, "tokenCount", embedding, "createdAt")
      VALUES (${crypto.randomUUID()}, ${documentId}, ${kbId}, ${i}, ${chunk.pageContent}, ${tokenCount}, ${vectorStr}::vector, NOW())
    `;
    }
    await onProgress?.(90);
}
