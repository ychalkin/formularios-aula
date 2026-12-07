export default function StudentInfoBlock({
    studentInfo,
    studentFields,
    isEditing,
    onChangeStudentInfo,
    onToggleFieldRequirement,
}) {
    return (
        <section className="student-info-card">
            <div className="section-header-row">
                <div>
                    <h3 className="section-title">Datos del estudiante</h3>
                    <p className="section-subtitle">
                        Completa esta información antes de responder las preguntas.
                    </p>
                </div>

                {isEditing && (
                    <div className="requirement-toggles">
                        <label className="checkbox-inline">
                            <input
                                type="checkbox"
                                checked={studentFields.requireFullName}
                                onChange={(e) =>
                                    onToggleFieldRequirement("requireFullName", e.target.checked)
                                }
                            />
                            Nombre obligatorio
                        </label>

                        <label className="checkbox-inline">
                            <input
                                type="checkbox"
                                checked={studentFields.requireGrade}
                                onChange={(e) =>
                                    onToggleFieldRequirement("requireGrade", e.target.checked)
                                }
                            />
                            Grado obligatorio
                        </label>

                        <label className="checkbox-inline">
                            <input
                                type="checkbox"
                                checked={studentFields.requireSection}
                                onChange={(e) =>
                                    onToggleFieldRequirement("requireSection", e.target.checked)
                                }
                            />
                            Sección obligatoria
                        </label>
                    </div>
                )}
            </div>

            <div className="student-fields-grid">
                <label className="field-label">
                    Nombre completo {studentFields.requireFullName && <span className="req-star">*</span>}
                    <input
                        type="text"
                        value={studentInfo.fullName}
                        onChange={(e) => onChangeStudentInfo("fullName", e.target.value)}
                        placeholder="Ej. Ana María López Hernández"
                        required={studentFields.requireFullName}
                        className="text-input"
                    />
                </label>

                <label className="field-label">
                    Grado {studentFields.requireGrade && <span className="req-star">*</span>}
                    <input
                        type="text"
                        value={studentInfo.grade}
                        onChange={(e) => onChangeStudentInfo("grade", e.target.value)}
                        placeholder="Ej. 8.º Grado / 2.º Año"
                        required={studentFields.requireGrade}
                        className="text-input"
                    />
                </label>

                <label className="field-label">
                    Sección {studentFields.requireSection && <span className="req-star">*</span>}
                    <input
                        type="text"
                        value={studentInfo.section}
                        onChange={(e) => onChangeStudentInfo("section", e.target.value)}
                        placeholder='Ej. "A" o "B"'
                        required={studentFields.requireSection}
                        className="text-input"
                    />
                </label>
            </div>
        </section>
    );
}