import { task } from "@trigger.dev/sdk";
import prisma from "@/lib/prisma";
import { processDocument } from "@/lib/document-processor";

export const processDocumentTask = task({
    id: "process-document",
    run: async (payload: { documentId: string }) => {
        const { documentId } = payload;

        // 1. 更新状态为处理中
        const document = await prisma.document.update({
            where: { id: documentId },
            data: { status: "processing", progress: 0 },
        });

        try {
            // 2. 你的清洗/分块/向量化逻辑
            // 假设你有一个 processDocument 函数
            await processDocument({
                documentId,
                storageKey: document.storageKey,
                kbId: document.kbId,
                fileName: document.title,
                fileType: document.fileType,
                onProgress: async (progress) => {
                    await prisma.document.update({
                        where: { id: documentId },
                        data: { progress },
                    });
                },
            });

            // 3. 标记完成
            await prisma.document.update({
                where: { id: documentId },
                data: { status: "completed", progress: 100 },
            });

            return { success: true, documentId };
        } catch (error) {
            console.error("文档处理失败:", error);
            // 4. 标记失败
            await prisma.document.update({
                where: { id: documentId },
                data: { status: "failed" },
            });
            // throw error; // 抛出让 Trigger.dev 可以重试
        }
    },
});