import { NextResponse } from 'next/server';
import OSS from "ali-oss"

export const runtime = "nodejs"

// 后端签发临时凭证（STS）
export async function GET() {
    try {
        // 使用永久的 AK/SK 初始化 STS
        const sts = new OSS.STS({
            accessKeyId: process.env.ALIYUN_OSS_ACCESS_KEY_ID!,
            accessKeySecret: process.env.ALIYUN_OSS_ACCESS_KEY_SECRET!,
        });

        // 调用 AssumeRole 获取临时凭证（RAM 角色 ARN 从环境变量读取）
        const result = await sts.assumeRole(
            process.env.RAM_ROLE_ARN!,   // RAM 角色 ARN（在阿里云 RAM 控制台创建）
            '',                          // 附加策略，空表示使用角色自身权限
            3600,                      // 有效期 3600 秒（1 小时）
        );

        return NextResponse.json({
            AccessKeyId: result.credentials.AccessKeyId,
            AccessKeySecret: result.credentials.AccessKeySecret,
            SecurityToken: result.credentials.SecurityToken,
            Expiration: result.credentials.Expiration,
            region: process.env.ALIYUN_OSS_REGION,    // 如 oss-cn-hangzhou
            bucket: process.env.ALIYUN_OSS_BUCKET,    // 你的 bucket 名
        });
    } catch (error) {
        console.error('STS 令牌生成失败：', error);
        return NextResponse.json({ error: '无法获取上传凭证' }, { status: 500 });
    }
}

