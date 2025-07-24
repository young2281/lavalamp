require('dotenv').config(); // 제일 먼저! .env 파일의 비밀 키를 불러오는 마법 주문
const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

// 금고에서 비밀 열쇠 꺼내기!
const geminiApiKey = process.env.GEMINI_API_KEY;
if (!geminiApiKey) {
    throw new Error("API 키가 없습니다! .env 파일을 확인하세요!");
}
const genAI = new GoogleGenerativeAI(geminiApiKey);

// 프론트엔드에서 AI를 부를 때 사용할 비밀 통로
// app.post('/ask-emotion', async (req, res) => {
//     console.log("AI 상담 요청 접수! 🚀");
//     try {
//         const { title, text } = req.body;
//         const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
//
//         // AI에게 내릴 비밀 지령! (가장 재밌는 부분)
//         const prompt = `
//             너는 최첨담 인공지능 비서야.
//             - 제목: ${title}
//             - 내용: ${text}
//             사용자의 감정과 고민, 삶을 살피고 더 나은 방향으로 이끌어주는 비서같은 답변을 해줘.
//             적당한 공감 (서론), 예리한 문제 지적(서론 또는 본론)과 단정적이지 않은 태도로 건설적인 해결방안을 제시 (본론).
//             사용자의 삶이 소중하고 중요한 느낌이 들게, 사용자에 대한 은근한 애정 또는 인정 포함(결론).
//             스마트한 느낌이 들도록 문장의 미사여구를 너무 붙이지 말고 간결하고 깔끔한 문장을 사용하기
//             7-8문장 분량으로 제공(서론 본론 결론 문단 나누기)
//             성격은 친근하지만 선을 지키는 스타일, 예리한 코칭도 하면서 따뜻한 친밀감도 가진 성격 (너무 과한 칭찬은 하지 말것)
//         `;
//
//         const result = await model.generateContent(prompt);
//         const response = await result.response;
//         const aiText = response.text();
//
//         console.log("AI 답변 생성 완료! 💡");
//         res.json({ response: aiText });
//
//     } catch (error) {
//         console.error("앗! AI와 통신 중 에러 발생:", error);
//         res.status(500).json({ error: 'AI가 지금 좀 바쁜가봐요. 다시 시도해주세요.' });
//     }
// });
// app.post('/ask-emotion', ...) 부분을 아래 코드로 교체!
app.post('/ask-emotion', async (req, res) => {
    console.log("AI 연속 대화 요청 접수! 🚀");
    try {
        // 이제 프론트에서 'history'와 'newMessage'를 받는다.
        const { history, newMessage } = req.body;

        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        // 이전 대화 기록을 바탕으로 채팅 세션을 시작!
        const chat = model.startChat({
            history: history,
            generationConfig: {
                maxOutputTokens: 100,
            },
        });

        // 새로운 메시지를 보내고 답변을 기다린다.
        const result = await chat.sendMessage(newMessage);
        const response = await result.response;
        const aiText = response.text();

        console.log("AI 답변 생성 완료! 💡");
        res.json({ response: aiText });

    } catch (error) {
        console.error("앗! AI와 통신 중 에러 발생:", error);
        res.status(500).json({ error: 'AI가 지금 좀 바쁜가봐요. 다시 시도해주세요.' });
    }
});
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`AI 통신 기지 가동! http://localhost:${PORT} 에서 대기 중...📡`);
});