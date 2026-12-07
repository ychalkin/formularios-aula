export const initialFormState = {
    institutionName: "Nombre de tu Institución Educativa",
    institutionLogo: "", // Aquí se guardará la imagen o URL del logo
    formTitle: "Evaluación Diagnóstica",
    formDescription: "Completa tus datos personales y responde cada pregunta con atención.",
    studentFields: {
        requireFullName: true,
        requireGrade: true,
        requireSection: true,
    },
    questions: [
        {
            id: "q-1",
            customLabel: "Pregunta 1",
            type: "short_text", // short_text | long_text | multiple_choice | media_upload | section_text
            prompt: "Escribe un ejemplo de oración en presente simple.",
            points: 2,
            media: {
                type: "none", // none | image | video
                url: "",
            },
            options: [],
            correctOptionId: "",
            allowedUploadTypes: ["image", "video", "document"],
        },
        {
            id: "q-2",
            customLabel: "Pregunta 2",
            type: "multiple_choice",
            prompt: "Selecciona la opción correcta según lo visto en clase:",
            points: 2,
            media: {
                type: "none",
                url: "",
            },
            options: [
                { id: "opt-1", text: "Respuesta correcta (1 buena)", isCorrect: true },
                { id: "opt-2", text: "Distractor 1 (mala)", isCorrect: false },
                { id: "opt-3", text: "Distractor 2 (mala)", isCorrect: false },
                { id: "opt-4", text: "Distractor 3 (mala)", isCorrect: false },
            ],
            correctOptionId: "opt-1",
            allowedUploadTypes: [],
        },
    ],
};