import path from "node:path";

export const uploadRoot = () => path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOAD_DIR || "./uploads");
export const FILE_PATTERN = /^(avatar|post|event|campaign|proof|chat|site)\/[a-f0-9-]{36}\.webp$/;
