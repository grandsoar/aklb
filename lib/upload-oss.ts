import { getFileMD5 } from "./file-md5"

export async function createOSSClient() {
    const { default: OSS } = await import("ali-oss")

    const res = await fetch("/api/upload/token")

    if (!res.ok) {
        throw new Error("获取 OSS 上传凭证失败")
    }

    const token = await res.json()

    if (
        !token.AccessKeyId ||
        !token.AccessKeySecret ||
        !token.SecurityToken ||
        !token.region ||
        !token.bucket
    ) {
        throw new Error("OSS STS token 字段不完整")
    }
    const client = new OSS({
        region: token.region,
        accessKeyId: token.AccessKeyId,
        accessKeySecret: token.AccessKeySecret,
        stsToken: token.SecurityToken,
        bucket: token.bucket,
        secure: true,
        refreshSTSToken: async () => {
            const refreshRes = await fetch("/api/upload/token")

            if (!refreshRes.ok) {
                throw new Error("刷新 OSS 上传凭证失败")
            }

            const refreshToken = await refreshRes.json()

            return {
                accessKeyId: refreshToken.AccessKeyId,
                accessKeySecret: refreshToken.AccessKeySecret,
                stsToken: refreshToken.SecurityToken,
            }
        },
    })
    return client
}

export async function uploadFileToOSS(file: File) {
    const client = await createOSSClient()
    // 1. 计算文件 MD5
    const md5 = await getFileMD5(file);
    const ext = file.name.split('.').pop() || '';
    const key = `tmp/uploads/${md5}.${ext}`;   // key 稳定可预测

    const result = await client.multipartUpload(key, file, {
        progress: (p) => {
            console.log(`上传进度：${Math.floor(p * 100)}%`)
        },
    })

    return {
        ossKey: key,
    }
}

export async function uploadMultipleFilesToOSS(files: File[]) {
    const client = await createOSSClient()

    const uploads = files.map(async (file) => {
        const md5 = await getFileMD5(file);
        const ext = file.name.split('.').pop() || '';
        const key = `tmp/uploads/${md5}.${ext}`;   // key 稳定可预测

        return client
            .multipartUpload(key, file, {
                progress: (p) => {
                    console.log(`${file.name} 上传进度：${Math.floor(p * 100)}%`)
                },
            })
            .then((result) => ({
                ossKey: key,
            }))
    })

    return Promise.all(uploads)
}