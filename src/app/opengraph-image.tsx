import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { profile } from "@/data/content";

export const alt = `${profile.name}, ${profile.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when the site is shared on LinkedIn, Slack, WhatsApp and the like. */
export default async function Image() {
    const photo = await readFile(join(process.cwd(), "public", profile.photo), "base64");

    return new ImageResponse(
        (
            <div style={{ width: "100%", height: "100%", display: "flex", background: "#050505", color: "#fff" }}>
                <div style={{ width: 780, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 56px 0 72px" }}>
                    <div style={{ fontSize: 26, color: "#fbbf24" }}>{profile.role}</div>
                    <div style={{ marginTop: 20, fontSize: 92, lineHeight: 1, letterSpacing: -3 }}>{profile.firstName}</div>
                    <div style={{ fontSize: 92, lineHeight: 1.05, letterSpacing: -3 }}>{profile.lastName}</div>
                    <div style={{ marginTop: 32, fontSize: 28, lineHeight: 1.45, color: "#c4c4c4" }}>{profile.tagline}</div>
                </div>
                <img src={`data:image/jpeg;base64,${photo}`} alt="" width={420} height={630} style={{ objectFit: "cover" }} />
            </div>
        ),
        size,
    );
}
