import InstitutionHeader from "./InstitutionHeader";
import StudentInfoBlock from "./StudentInfoBlock";

function getEmbedVideoUrl(url) {
    if (!url) return "";
    const watchMatch = url.match(/youtube\.com\/watch\?v=([^&]+)/);
    if (watchMatch?.[1]) {
        return `https://www.youtube.com/embed/${watchMatch[1]}`;
    }
    const shortMatch = url.match(/youtu\.be\/([^?&]+)/);
    if (shortMatch?.[1]) {
        return `https://www.youtube.com/embed/${shortMatch[1]}`;
    }
    return url;
}

export default function StudentFormView({
    formData,
    studentInfo,
    answers,
    onChangeStudentInfo,
    onChangeAnswer,
    onSubmitForm,
}) {
    const handleStudentFileChange = (questionId, event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
            const currentAnswer = answers[questionId] || {};
            onChangeAnswer(questionId, {
                ...currentAnswer,
                fileName: file.name,
                fileType: file.type,
                fileDataUrl: typeof reader.result === "string" ? reader.result : "",
            });
        };
        reader.readAsDataURL(file);
    };

    const handleVideoLinkChange = (questionId, videoLink) => {
        const currentAnswer = answers[questionId] || {};
        onChangeAnswer(questionId, {
            ...currentAnswer,
            videoLink,
        });
    };

    return (
        <form onSubmit={onSubmitForm} className="form-container">
            <InstitutionHeader formData={formData} isEditing={false} />

            <StudentInfoBlock
                studentInfo={studentInfo}
                studentFields={formData.studentFields}
                isEditing={false}
                onChangeStudentInfo={onChangeStudentInfo}
            />

            <div className="questions-stack">
                {formData.questions.map((q, index) => {
                    const isSectionBlock =
                        q.type === "section_text" || q.type === "text_block";
                    const questionLabel =
                        q.customLabel && q.customLabel.trim() !== ""
                            ? q.customLabel
                            : `Pregunta ${index + 1}`;
                    const currentAnswer = answers[q.id];
                    const mediaType = q.media?.type || "none";
                    const mediaUrl = q.media?.url || "";

                    if (isSectionBlock) {
                        return (
                            <section key={q.id} className="student-section-card">
                                <p className="student-section-text">{q.prompt}</p>

                                {mediaType !== "none" && mediaUrl && (
                                    <div className="media-preview">
                                        {mediaType === "image" ? (
                                            <img
                                                src={mediaUrl}
                                                alt="Apoyo visual de la sección"
                                                className="preview-img"
                                            />
                                        ) : mediaUrl.includes("youtube.com") ||
                                            mediaUrl.includes("youtu.be") ? (
                                            <iframe
                                                src={getEmbedVideoUrl(mediaUrl)}
                                                title="Video de apoyo de la sección"
                                                className="preview-video-frame"
                                                allowFullScreen
                                            />
                                        ) : (
                                            <video
                                                src={mediaUrl}
                                                controls
                                                className="preview-video"
                                            />
                                        )}
                                    </div>
                                )}
                            </section>
                        );
                    }
                    return (
                        <section key={q.id} className="student-question-card">
                            <div className="question-top-row">
                                <span className="question-badge">{questionLabel}</span>
                                <span className="points-pill">{q.points} pts</span>
                            </div>

                            <h3 className="student-question-prompt">{q.prompt}</h3>

                            {mediaType !== "none" && mediaUrl && (
                                <div className="media-preview">
                                    {mediaType === "image" ? (
                                        <img
                                            src={mediaUrl}
                                            alt={`Referencia visual de ${questionLabel}`}
                                            className="preview-img"
                                        />
                                    ) : mediaUrl.includes("youtube.com") ||
                                        mediaUrl.includes("youtu.be") ? (
                                        <iframe
                                            src={getEmbedVideoUrl(mediaUrl)}
                                            title={`Video de referencia de ${questionLabel}`}
                                            className="preview-video-frame"
                                            allowFullScreen
                                        />
                                    ) : (
                                        <video src={mediaUrl} controls className="preview-video" />
                                    )}
                                </div>
                            )}

                            {q.type === "short_text" && (
                                <input
                                    type="text"
                                    value={currentAnswer || ""}
                                    onChange={(e) => onChangeAnswer(q.id, e.target.value)}
                                    placeholder="Escribe tu respuesta corta..."
                                    required
                                    className="text-input"
                                />
                            )}

                            {q.type === "long_text" && (
                                <textarea
                                    rows="4"
                                    value={currentAnswer || ""}
                                    onChange={(e) => onChangeAnswer(q.id, e.target.value)}
                                    placeholder="Desarrolla tu respuesta aquí..."
                                    required
                                    className="textarea-input"
                                />
                            )}

                            {q.type === "multiple_choice" && (
                                <div className="student-options-list">
                                    {(q.options || []).map((opt) => (
                                        <label key={opt.id} className="student-option-item">
                                            <input
                                                type="radio"
                                                name={`student-q-${q.id}`}
                                                checked={currentAnswer === opt.id}
                                                onChange={() => onChangeAnswer(q.id, opt.id)}
                                                required
                                            />
                                            <span>{opt.text}</span>
                                        </label>
                                    ))}
                                </div>
                            )}

                            {q.type === "media_upload" && (
                                <div className="student-upload-box">
                                    <label className="upload-btn">
                                        Subir captura, foto, video o archivo
                                        <input
                                            type="file"
                                            accept="image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip"
                                            onChange={(e) => handleStudentFileChange(q.id, e)}
                                            hidden
                                        />
                                    </label>

                                    {(q.allowedUploadTypes || []).includes("video") && (
                                        <input
                                            type="text"
                                            value={currentAnswer?.videoLink || ""}
                                            onChange={(e) =>
                                                handleVideoLinkChange(q.id, e.target.value)
                                            }
                                            placeholder="O pega aquí el enlace de tu video (YouTube, Drive, etc.)"
                                            className="text-input"
                                        />
                                    )}

                                    {currentAnswer?.fileName && (
                                        <div className="file-attached-info">
                                            <strong>Archivo adjunto:</strong> {currentAnswer.fileName}
                                        </div>
                                    )}

                                    {currentAnswer?.fileDataUrl &&
                                        currentAnswer?.fileType?.startsWith("image/") && (
                                            <div className="media-preview">
                                                <img
                                                    src={currentAnswer.fileDataUrl}
                                                    alt={`Captura subida por el alumno en ${questionLabel}`}
                                                    className="preview-img"
                                                />
                                            </div>
                                        )}

                                    {currentAnswer?.fileDataUrl &&
                                        currentAnswer?.fileType?.startsWith("video/") && (
                                            <div className="media-preview">
                                                <video
                                                    src={currentAnswer.fileDataUrl}
                                                    controls
                                                    className="preview-video"
                                                />
                                            </div>
                                        )}
                                </div>
                            )}
                        </section>
                    );
                })}
            </div>

            <div className="submit-bar">
                <button type="submit" className="primary-btn submit-btn">
                    Enviar respuestas
                </button>
            </div>
        </form>
    );
}