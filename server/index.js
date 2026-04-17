import { GoogleGenAI } from "@google/genai";
import { fileURLToPath } from "url";
import { dirname } from "path";
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
import dotenv from "dotenv";
dotenv.config({ path: path.join(__dirname, ".env") });
import express from "express";
import multer from "multer";
import fs from "fs/promises";
import path from "path";
// cors import removed (not needed without npm)

const app = express();
const upload = multer();
const port = 3000;

// Serve static front‑end files (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, '..', 'client')));

// Health check endpoint
app.get('/api/health', (req, res) => {
	res.json({ status: 'ok' });
});


const ai = new GoogleGenAI({
	apiKey: process.env.GEMINI_API_KEY,
});
const MODEL_GEMINI = "gemini-2.5-flash-lite";

// cors middleware removed
app.use(express.json());
app.get("/", (req, res) => {
	res.send("Hello Renn!!");
});

app.post("/ren/chat", async (req, res) => {
	const { conversation } = req.body;

	try {
		if (!Array.isArray(conversation))
			throw new Error("conversation must be an array of messages");

		// Your chat logic here
		const contents = conversation.map(({ role, text }) => ({
			role: role === 'bot' ? 'model' : role, // ensure role is 'user' or 'model'
			parts: [{ text: String(text || "") }],
		}));
		const response = await ai.models.generateContent({
			model: MODEL_GEMINI,
			contents,
			config: {
				temperature: 0.7,
				systemInstruction: "use bahasa, jelas singkat padat",
			},
		});
		res.status(200).json({ result: response.text });
	} catch (e) {
		console.log(e);
		res.status(500).json({ message: e.message });
	}
});

app.post("/generate-text", async (req, res) => {
	const { prompt } = req.body;

	try {
		const response = await ai.models.generateContent({
			model: MODEL_GEMINI,
			contents: prompt,
		});

		res.status(200).json({ result: response.text });
	} catch (e) {
		console.log(e);
		res.status(500).json({ message: e.message });
	}
});

app.post("/generate-from-image", upload.single("image"), async (req, res) => {
	const { prompt } = req.body;
	const base64Image = req.file.buffer.toString("base64");

	try {
		const response = await ai.models.generateContent({
			model: MODEL_GEMINI,
			contents: [
				{ text: prompt, type: "text" },
				{ inlineData: { data: base64Image, mimeType: req.file.mimetype } },
			],
		});

		res.status(200).json({ result: response.text });
	} catch (e) {
		console.log(e);
		res.status(500).json({ message: e.message });
	}
});

app.post(
	"/generate-from-document",
	upload.single("document"),
	async (req, res) => {
		const { prompt } = req.body;
		const base64Document = req.file.buffer.toString("base64");

		try {
			const response = await ai.models.generateContent({
				model: MODEL_GEMINI,
				contents: [
					{
						text: prompt ?? "buatkan ringkasan untuk dokumen berikut ",
						type: "text",
					},
					{ inlineData: { data: base64Document, mimeType: req.file.mimetype } },
				],
			});

			res.status(200).json({ result: response.text });
		} catch (e) {
			console.log(e);
			res.status(500).json({ message: e.message });
		}
	},
);

app.post("/generate-from-audio", upload.single("audio"), async (req, res) => {
	const { prompt } = req.body;
	const base64Audio = req.file.buffer.toString("base64");

	try {
		const response = await ai.models.generateContent({
			model: MODEL_GEMINI,
			contents: [
				{
					text: prompt ?? "buatkan transkrip dari rekaman berikut ",
					type: "text",
				},
				{ inlineData: { data: base64Audio, mimeType: req.file.mimetype } },
			],
		});

		res.status(200).json({ result: response.text });
	} catch (e) {
		console.log(e);
		res.status(500).json({ message: e.message });
	}
});

app.listen(port, () => {
	console.log(`Example app listening on port ${port}`);
});

async function main() {
	const response = await ai.models.generateContent({
		model: "gemini-2.5-flash-lite",
		contents: "what time is it in jakarta?",
	});
	console.log(response.text);
}

main();
