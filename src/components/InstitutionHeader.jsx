export default function InstitutionHeader({
    formData,
    isEditing,
    onChangeField,
    onLogoUpload,
}) {
    const handleFileChange = (event) => {
        const file = event.target.files?.[0];
        if (!file || !onLogoUpload) return;

        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") {
                onLogoUpload(reader.result);
            }
        };
        reader.readAsDataURL(file);
    };

    return (
        <header className="institution-header">
            <div className="institution-top-bar">
                <div className="institution-logo-box">
                    {formData.institutionLogo ? (
                        <img
                            src={formData.institutionLogo}
                            alt={`Logo de ${formData.institutionName || "la institución"}`}
                            className="institution-logo-img"
                        />
                    ) : (
                        <div className="institution-logo-placeholder">Sin logo</div>
                    )}
                </div>

                <div className="institution-meta">
                    {isEditing ? (
                        <>
                            <label className="field-label">
                                Nombre de la institución
                                <input
                                    type="text"
                                    value={formData.institutionName}
                                    onChange={(e) => onChangeField("institutionName", e.target.value)}
                                    placeholder="Ej. Centro Escolar / Colegio..."
                                    className="text-input"
                                />
                            </label>

                            <div className="logo-controls">
                                <label className="upload-btn">
                                    Subir logo (imagen)
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        hidden
                                    />
                                </label>

                                <input
                                    type="text"
                                    value={formData.institutionLogo}
                                    onChange={(e) => onChangeField("institutionLogo", e.target.value)}
                                    placeholder="O pega aquí una URL del logo"
                                    className="text-input compact-input"
                                />
                            </div>
                        </>
                    ) : (
                        <h2 className="institution-name">{formData.institutionName}</h2>
                    )}
                </div>
            </div>

            <div className="form-title-block">
                {isEditing ? (
                    <>
                        <label className="field-label">
                            Título de la evaluación o formulario
                            <input
                                type="text"
                                value={formData.formTitle}
                                onChange={(e) => onChangeField("formTitle", e.target.value)}
                                placeholder="Título del formulario"
                                className="title-input"
                            />
                        </label>

                        <label className="field-label">
                            Indicaciones generales para el estudiante
                            <textarea
                                rows="2"
                                value={formData.formDescription}
                                onChange={(e) => onChangeField("formDescription", e.target.value)}
                                placeholder="Instrucciones del examen..."
                                className="textarea-input"
                            />
                        </label>
                    </>
                ) : (
                    <>
                        <h1 className="form-title">{formData.formTitle}</h1>
                        <p className="form-description">{formData.formDescription}</p>
                    </>
                )}
            </div>
        </header>
    );
}