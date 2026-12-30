import { readFileSync } from "node:fs";
import { GLYPHS, rig } from "./arts.mjs";
export const funding = () => readFileSync(`${process.cwd()}/src/sections/funding.html`, "utf8").replace("{{rig}}", rig).replace(/\{\{glyph:(\w+)\}\}/g, (_, n) => GLYPHS[n]);
