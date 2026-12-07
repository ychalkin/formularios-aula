import { useEffect, useState } from "react";
import "./App.css";

const STORAGE_FORM_KEY = "formularios_aula_todo_en_uno_v1";
const STORAGE_SUBMISSIONS_KEY = "formularios_aula_entregas_v1";
const CLAVE_DOCENTE = "docente2026";

const PLANTILLA_INICIAL = {
  nombreInstitucion: "Nombre de tu Institución Educativa",
  logoUrl: "",
  titulo: "Evaluación Diagnóstica",
  indicaciones: "Completa tus datos personales y responde cada pregunta con atención.",
  obligatorios: {
    nombre: true,
    grado: true,
    seccion: true,
  },
  preguntas: [
    {
      id: "b-1",
      tipo: "bloque_texto",
      enunciado: "Sección 1: Indicaciones generales",
      puntos: 0,
      recurso: { tipo: "ninguno", url: "" },
      opciones: [],
    },
    {
      id: "p-1",
      tipo: "opcion_multiple",
      enunciado: "Selecciona la respuesta correcta según lo visto en clase:",
      puntos: 2,
      recurso: { tipo: "ninguno", url: "" },
      opciones: [
        { id: "o-1", texto: "Opción correcta", esCorrecta: true },
        { id: "o-2", texto: "Opción incorrecta 1", esCorrecta: false },
        { id: "o-3", texto: "Opción incorrecta 2", esCorrecta: false },
        { id: "o-4", texto: "Opción incorrecta 3", esCorrecta: false },
      ],
    },
    {
      id: "p-2",
      tipo: "respuesta_corta",
      enunciado: "Escribe una respuesta corta sobre el tema de hoy:",
      puntos: 2,
      recurso: { tipo: "ninguno", url: "" },
      opciones: [],
    },
  ],
};

function convertirVideoEmbed(url) {
  if (!url) return "";
  const ytWatch = url.match(/youtube\.com\/watch\?v=([^&]+)/);
  if (ytWatch?.[1]) return `https://www.youtube.com/embed/${ytWatch[1]}`;
  const ytShort = url.match(/youtu\.be\/([^?&]+)/);
  if (ytShort?.[1]) return `https://www.youtube.com/embed/${ytShort[1]}`;
  return url;
}

function crearOpcionesConDistractores(enunciado, respuestaBuena) {
  const tema = (enunciado || "el tema de la clase").trim();
  const buena = (respuestaBuena || "Respuesta correcta").trim();

  return [
    { id: `opt-${Date.now()}-1`, texto: buena, esCorrecta: true },
    {
      id: `opt-${Date.now()}-2`,
      texto: `Distractor 1: afirmación distinta a "${buena}" sobre ${tema}.`,
      esCorrecta: false,
    },
    {
      id: `opt-${Date.now()}-3`,
      texto: `Distractor 2: confusión común respecto a ${tema}.`,
      esCorrecta: false,
    },
    {
      id: `opt-${Date.now()}-4`,
      texto: `Distractor 3: opción incompleta o incorrecta para ${tema}.`,
      esCorrecta: false,
    },
  ];
}

function evaluarEntrega(preguntas, respuestas, notasManuales = {}) {
  let puntosAuto = 0;
  let maxAuto = 0;
  let puntosManual = 0;
  let maxManual = 0;

  const detalle = preguntas.map((preg, idx) => {
    if (preg.tipo === "bloque_texto") {
      return {
        preguntaId: preg.id,
        numero: idx + 1,
        enunciado: preg.enunciado,
        tipo: preg.tipo,
        esBloqueTexto: true,
        esAutomatica: false,
        revisada: true,
        ganado: 0,
        maximo: 0,
        textoRespuesta: "Bloque informativo / sección",
      };
    }

    const resp = respuestas[preg.id];
    const pts = Number(preg.puntos) || 1;

    if (preg.tipo === "opcion_multiple") {
      maxAuto += pts;
      const elegida = (preg.opciones || []).find((op) => op.id === resp);
      const acierto = Boolean(elegida?.esCorrecta);
      const ganado = acierto ? pts : 0;
      puntosAuto += ganado;

      return {
        preguntaId: preg.id,
        numero: idx + 1,
        enunciado: preg.enunciado,
        tipo: preg.tipo,
        esAutomatica: true,
        acierto,
        ganado,
        maximo: pts,
        textoRespuesta: elegida?.texto || "Sin responder",
      };
    }

    maxManual += pts;
    const notaGuardada = notasManuales[preg.id];
    const tieneNota = typeof notaGuardada === "number" && !Number.isNaN(notaGuardada);
    const ganado = tieneNota ? Math.min(pts, Math.max(0, notaGuardada)) : 0;
    puntosManual += ganado;

    let textoRespuesta = "Sin responder";
    if (preg.tipo === "respuesta_corta" || preg.tipo === "respuesta_larga") {
      textoRespuesta = resp || "Sin responder";
    } else if (preg.tipo === "entrega_archivo") {
      const partes = [];
      if (resp?.nombreArchivo) partes.push(`Archivo: ${resp.nombreArchivo}`);
      if (resp?.enlaceVideo) partes.push(`Video: ${resp.enlaceVideo}`);
      textoRespuesta = partes.length > 0 ? partes.join(" | ") : "Sin archivo ni enlace";
    }

    return {
      preguntaId: preg.id,
      numero: idx + 1,
      enunciado: preg.enunciado,
      tipo: preg.tipo,
      esAutomatica: false,
      revisada: tieneNota,
      ganado,
      maximo: pts,
      textoRespuesta,
      cruda: resp,
    };
  });

  return {
    detalle,
    puntosAuto,
    maxAuto,
    puntosManual,
    maxManual,
    totalGanado: puntosAuto + puntosManual,
    totalMaximo: maxAuto + maxManual,
  };
}

export default function App() {
  const [formulario, setFormulario] = useState(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_FORM_KEY);
      return guardado ? JSON.parse(guardado) : PLANTILLA_INICIAL;
    } catch {
      return PLANTILLA_INICIAL;
    }
  });

  const [entregas, setEntregas] = useState(() => {
    try {
      const guardadas = localStorage.getItem(STORAGE_SUBMISSIONS_KEY);
      return guardadas ? JSON.parse(guardadas) : [];
    } catch {
      return [];
    }
  });

  const [esDocente, setEsDocente] = useState(false);
  const [claveInput, setClaveInput] = useState("");
  const [errorClave, setErrorClave] = useState("");
  const [vista, setVista] = useState("alumno");

  const [alumno, setAlumno] = useState({ nombre: "", grado: "", seccion: "" });
  const [respuestas, setRespuestas] = useState({});
  const [ultimaEntrega, setUltimaEntrega] = useState(null);
  const [filtroGrado, setFiltroGrado] = useState("");
  const [filtroSeccion, setFiltroSeccion] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FORM_KEY, JSON.stringify(formulario));
    } catch { }
  }, [formulario]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SUBMISSIONS_KEY, JSON.stringify(entregas));
    } catch { }
  }, [entregas]);

  const iniciarDocente = (e) => {
    e.preventDefault();
    if (claveInput.trim() === CLAVE_DOCENTE) {
      setEsDocente(true);
      setVista("editar");
      setClaveInput("");
      setErrorClave("");
    } else {
      setErrorClave("Clave incorrecta");
    }
  };

  const cerrarDocente = () => {
    setEsDocente(false);
    if (vista === "editar") setVista("alumno");
  };

  const subirArchivoDataUrl = (evento, alCargar) => {
    const archivo = evento.target.files?.[0];
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = () => {
      if (typeof lector.result === "string") alCargar(lector.result, archivo);
    };
    lector.readAsDataURL(archivo);
  };

  const cambiarCampoForm = (campo, valor) => {
    if (!esDocente) return;
    setFormulario((prev) => ({ ...prev, [campo]: valor }));
  };

  const cambiarObligatorio = (campo, marcado) => {
    if (!esDocente) return;
    setFormulario((prev) => ({
      ...prev,
      obligatorios: { ...prev.obligatorios, [campo]: marcado },
    }));
  };

  const agregarPregunta = () => {
    if (!esDocente) return;
    const id = `p-${Date.now()}`;
    setFormulario((prev) => ({
      ...prev,
      preguntas: [
        ...prev.preguntas,
        {
          id,
          tipo: "opcion_multiple",
          enunciado: "Nueva pregunta:",
          puntos: 2,
          recurso: { tipo: "ninguno", url: "" },
          opciones: [
            { id: `${id}-1`, texto: "Respuesta correcta", esCorrecta: true },
            { id: `${id}-2`, texto: "Opción incorrecta 1", esCorrecta: false },
            { id: `${id}-3`, texto: "Opción incorrecta 2", esCorrecta: false },
            { id: `${id}-4`, texto: "Opción incorrecta 3", esCorrecta: false },
          ],
        },
      ],
    }));
  };

  const agregarBloqueTexto = () => {
    if (!esDocente) return;
    const id = `b-${Date.now()}`;
    setFormulario((prev) => ({
      ...prev,
      preguntas: [
        ...prev.preguntas,
        {
          id,
          tipo: "bloque_texto",
          enunciado: "Sección / Indicaciones:",
          puntos: 0,
          recurso: { tipo: "ninguno", url: "" },
          opciones: [],
        },
      ],
    }));
  };

  const actualizarPregunta = (id, cambios) => {
    if (!esDocente) return;
    setFormulario((prev) => ({
      ...prev,
      preguntas: prev.preguntas.map((p) => (p.id === id ? { ...p, ...cambios } : p)),
    }));
  };

  const eliminarPregunta = (id) => {
    if (!esDocente) return;
    setFormulario((prev) => ({
      ...prev,
      preguntas: prev.preguntas.filter((p) => p.id !== id),
    }));
  };

  const moverPregunta = (indice, paso) => {
    if (!esDocente) return;
    const destino = indice + paso;
    if (destino < 0 || destino >= formulario.preguntas.length) return;
    setFormulario((prev) => {
      const copia = [...prev.preguntas];
      const [movida] = copia.splice(indice, 1);
      copia.splice(destino, 0, movida);
      return { ...prev, preguntas: copia };
    });
  };

  const generarUnaBuenaYTresMalas = (preg) => {
    if (!esDocente) return;
    const actualBuena = (preg.opciones || []).find((o) => o.esCorrecta);
    actualizarPregunta(preg.id, {
      opciones: crearOpcionesConDistractores(
        preg.enunciado,
        actualBuena?.texto || "Respuesta correcta"
      ),
    });
  };

  const marcarOpcionCorrecta = (pregId, opcionId) => {
    if (!esDocente) return;
    const objetivo = formulario.preguntas.find((p) => p.id === pregId);
    if (!objetivo) return;
    actualizarPregunta(pregId, {
      opciones: (objetivo.opciones || []).map((op) => ({
        ...op,
        esCorrecta: op.id === opcionId,
      })),
    });
  };

  const cambiarTextoOpcion = (pregId, opcionId, texto) => {
    if (!esDocente) return;
    const objetivo = formulario.preguntas.find((p) => p.id === pregId);
    if (!objetivo) return;
    actualizarPregunta(pregId, {
      opciones: (objetivo.opciones || []).map((op) =>
        op.id === opcionId ? { ...op, texto } : op
      ),
    });
  };

  const enviarFormulario = (e) => {
    e.preventDefault();
    const nuevaEntrega = {
      id: `ent-${Date.now()}`,
      alumno: { ...alumno },
      respuestas: { ...respuestas },
      notasManuales: {},
      fecha: new Date().toLocaleString(),
    };
    setEntregas((prev) => [nuevaEntrega, ...prev]);
    setUltimaEntrega(nuevaEntrega);
    setVista("resultados");
  };

  const asignarNotaManual = (entregaId, preguntaId, valor) => {
    if (!esDocente) return;
    setEntregas((prev) =>
      prev.map((ent) =>
        ent.id === entregaId
          ? {
            ...ent,
            notasManuales: {
              ...ent.notasManuales,
              [preguntaId]: valor === "" ? "" : Number(valor),
            },
          }
          : ent
      )
    );
  };

  const exportarCsv = () => {
    const encabezados = [
      "Institucion",
      "Nombre completo",
      "Grado",
      "Seccion",
      "Fecha",
      "Puntos obtenidos",
      "Puntos totales",
    ];
    const filas = entregasFiltradas.map((ent) => {
      const ev = evaluarEntrega(formulario.preguntas, ent.respuestas, ent.notasManuales);
      return [
        formulario.nombreInstitucion,
        ent.alumno?.nombre || "",
        ent.alumno?.grado || "",
        ent.alumno?.seccion || "",
        ent.fecha || "",
        ev.totalGanado,
        ev.totalMaximo,
      ]
        .map((c) => `"${String(c).replaceAll('"', '""')}"`)
        .join(",");
    });

    const csv = "\uFEFF" + [encabezados.join(","), ...filas].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resultados-aula.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const entregasFiltradas = entregas.filter((ent) => {
    const okGrado =
      !filtroGrado.trim() ||
      (ent.alumno?.grado || "").toLowerCase().includes(filtroGrado.trim().toLowerCase());
    const okSeccion =
      !filtroSeccion.trim() ||
      (ent.alumno?.seccion || "")
        .toLowerCase()
        .includes(filtroSeccion.trim().toLowerCase());
    return okGrado && okSeccion;
  });

  const evaluacionUltima = ultimaEntrega
    ? evaluarEntrega(
      formulario.preguntas,
      ultimaEntrega.respuestas,
      ultimaEntrega.notasManuales
    )
    : null;
  return (
    <div className="app-shell">
      <nav className="top-nav">
        <div className="nav-tabs">
          <button
            type="button"
            onClick={() => setVista("alumno")}
            className={`nav-btn ${vista === "alumno" ? "active" : ""}`}
          >
            Formulario (Alumno)
          </button>
          {esDocente && (
            <button
              type="button"
              onClick={() => setVista("editar")}
              className={`nav-btn ${vista === "editar" ? "active" : ""}`}
            >
              Editar (Solo Docente)
            </button>
          )}
          <button
            type="button"
            onClick={() => setVista("resultados")}
            className={`nav-btn ${vista === "resultados" ? "active" : ""}`}
          >
            Resultados
          </button>
        </div>

        <div className="auth-panel">
          {!esDocente ? (
            <form onSubmit={iniciarDocente} className="login-inline-form">
              <input
                type="password"
                value={claveInput}
                onChange={(e) => setClaveInput(e.target.value)}
                placeholder="Clave docente (docente2026)"
                className="text-input compact-input"
              />
              <button type="submit" className="primary-btn compact-btn">
                Entrar a editar
              </button>
              {errorClave && <span className="error-text">{errorClave}</span>}
            </form>
          ) : (
            <div className="teacher-session-bar">
              <span className="teacher-badge">Modo Docente</span>
              <button
                type="button"
                onClick={cerrarDocente}
                className="secondary-btn compact-btn"
              >
                Salir
              </button>
            </div>
          )}
        </div>
      </nav>

      <main className="main-content">
        {vista === "editar" && esDocente && (
          <div className="editor-container">
            <section className="institution-header">
              <div className="institution-top-bar">
                <div className="institution-logo-box">
                  {formulario.logoUrl ? (
                    <img
                      src={formulario.logoUrl}
                      alt="Logo institución"
                      className="institution-logo-img"
                    />
                  ) : (
                    <span className="institution-logo-placeholder">Sin logo</span>
                  )}
                </div>

                <div className="institution-meta">
                  <label className="field-label">
                    Nombre de la institución
                    <input
                      type="text"
                      value={formulario.nombreInstitucion}
                      onChange={(e) =>
                        cambiarCampoForm("nombreInstitucion", e.target.value)
                      }
                      className="text-input"
                    />
                  </label>

                  <div className="logo-controls">
                    <label className="upload-btn">
                      Subir logo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(ev) =>
                          subirArchivoDataUrl(ev, (dataUrl) =>
                            cambiarCampoForm("logoUrl", dataUrl)
                          )
                        }
                        hidden
                      />
                    </label>
                    <input
                      type="text"
                      value={formulario.logoUrl}
                      onChange={(e) => cambiarCampoForm("logoUrl", e.target.value)}
                      placeholder="O pega URL del logo"
                      className="text-input compact-input"
                    />
                  </div>
                </div>
              </div>

              <div className="form-title-block">
                <label className="field-label">
                  Título del formulario o examen
                  <input
                    type="text"
                    value={formulario.titulo}
                    onChange={(e) => cambiarCampoForm("titulo", e.target.value)}
                    className="title-input"
                  />
                </label>
                <label className="field-label">
                  Indicaciones para el alumno
                  <textarea
                    rows="2"
                    value={formulario.indicaciones}
                    onChange={(e) => cambiarCampoForm("indicaciones", e.target.value)}
                    className="textarea-input"
                  />
                </label>
              </div>
            </section>

            <section className="student-info-card">
              <div className="section-header-row">
                <div>
                  <h3 className="section-title">Datos del alumno obligatorios</h3>
                  <p className="section-subtitle">
                    Marca cuáles datos debe completar el estudiante.
                  </p>
                </div>
                <div className="requirement-toggles">
                  <label className="checkbox-inline">
                    <input
                      type="checkbox"
                      checked={formulario.obligatorios.nombre}
                      onChange={(e) => cambiarObligatorio("nombre", e.target.checked)}
                    />
                    Nombre completo
                  </label>
                  <label className="checkbox-inline">
                    <input
                      type="checkbox"
                      checked={formulario.obligatorios.grado}
                      onChange={(e) => cambiarObligatorio("grado", e.target.checked)}
                    />
                    Grado
                  </label>
                  <label className="checkbox-inline">
                    <input
                      type="checkbox"
                      checked={formulario.obligatorios.seccion}
                      onChange={(e) => cambiarObligatorio("seccion", e.target.checked)}
                    />
                    Sección
                  </label>
                </div>
              </div>
            </section>

            <div className="questions-stack">
              {formulario.preguntas.map((preg, idx) => {
                const esTexto = preg.tipo === "bloque_texto";
                return (
                  <article key={preg.id} className="question-editor-card">
                    <div className="question-top-row">
                      <span className="question-badge">
                        {esTexto ? `Texto / Sección ${idx + 1}` : `Pregunta ${idx + 1}`}
                      </span>
                      <div className="question-controls">
                        <button
                          type="button"
                          onClick={() => moverPregunta(idx, -1)}
                          disabled={idx === 0}
                          className="secondary-btn"
                        >
                          Subir
                        </button>
                        <button
                          type="button"
                          onClick={() => moverPregunta(idx, 1)}
                          disabled={idx === formulario.preguntas.length - 1}
                          className="secondary-btn"
                        >
                          Bajar
                        </button>
                        {!esTexto && (
                          <label className="points-label">
                            Pts:
                            <input
                              type="number"
                              min="1"
                              value={preg.puntos}
                              onChange={(e) =>
                                actualizarPregunta(preg.id, {
                                  puntos: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              className="points-input"
                            />
                          </label>
                        )}
                        <button
                          type="button"
                          onClick={() => eliminarPregunta(preg.id)}
                          className="danger-btn"
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>

                    <div className="question-main-grid">
                      <label className="field-label">
                        {esTexto ? "Texto de sección / indicaciones" : "Enunciado"}
                        {esTexto ? (
                          <textarea
                            rows="2"
                            value={preg.enunciado}
                            onChange={(e) =>
                              actualizarPregunta(preg.id, { enunciado: e.target.value })
                            }
                            placeholder="Ej. Sección 1: Responde con base en el video"
                            className="textarea-input"
                          />
                        ) : (
                          <input
                            type="text"
                            value={preg.enunciado}
                            onChange={(e) =>
                              actualizarPregunta(preg.id, { enunciado: e.target.value })
                            }
                            className="text-input"
                          />
                        )}
                      </label>

                      <label className="field-label">
                        Tipo de bloque
                        <select
                          value={preg.tipo}
                          onChange={(e) =>
                            actualizarPregunta(preg.id, { tipo: e.target.value })
                          }
                          className="select-input"
                        >
                          <option value="bloque_texto">
                            Solo texto / Sección / Indicaciones (sin respuesta)
                          </option>
                          <option value="opcion_multiple">
                            Opción múltiple (1 buena + 3 malas)
                          </option>
                          <option value="respuesta_corta">Respuesta corta</option>
                          <option value="respuesta_larga">Respuesta larga</option>
                          <option value="entrega_archivo">
                            Alumno sube foto, captura, video o archivo
                          </option>
                        </select>
                      </label>
                    </div>

                    <div className="media-reference-box">
                      <div className="media-header">
                        <strong>Foto o video de apoyo para este bloque</strong>
                        <div className="media-actions">
                          <select
                            value={preg.recurso?.tipo || "ninguno"}
                            onChange={(e) =>
                              actualizarPregunta(preg.id, {
                                recurso: {
                                  tipo: e.target.value,
                                  url: preg.recurso?.url || "",
                                },
                              })
                            }
                            className="select-input compact-select"
                          >
                            <option value="ninguno">Sin foto ni video</option>
                            <option value="imagen">Foto / Imagen</option>
                            <option value="video">Video</option>
                          </select>
                          <label className="upload-btn">
                            Subir foto o video
                            <input
                              type="file"
                              accept="image/*,video/*"
                              onChange={(ev) =>
                                subirArchivoDataUrl(ev, (dataUrl, archivo) =>
                                  actualizarPregunta(preg.id, {
                                    recurso: {
                                      tipo: archivo.type.startsWith("video/")
                                        ? "video"
                                        : "imagen",
                                      url: dataUrl,
                                    },
                                  })
                                )
                              }
                              hidden
                            />
                          </label>
                        </div>
                      </div>

                      {preg.recurso?.tipo && preg.recurso.tipo !== "ninguno" && (
                        <>
                          <input
                            type="text"
                            value={preg.recurso.url || ""}
                            onChange={(e) =>
                              actualizarPregunta(preg.id, {
                                recurso: {
                                  tipo: preg.recurso.tipo,
                                  url: e.target.value,
                                },
                              })
                            }
                            placeholder="Pega enlace de YouTube, URL o sube archivo"
                            className="text-input"
                          />
                          {preg.recurso.url && preg.recurso.tipo === "imagen" && (
                            <img
                              src={preg.recurso.url}
                              alt="Apoyo visual"
                              className="preview-img"
                            />
                          )}
                          {preg.recurso.url && preg.recurso.tipo === "video" && (
                            <iframe
                              src={convertirVideoEmbed(preg.recurso.url)}
                              title="Video de apoyo"
                              className="preview-video-frame"
                              allowFullScreen
                            />
                          )}
                        </>
                      )}
                    </div>

                    {preg.tipo === "opcion_multiple" && (
                      <div className="mcq-builder-box">
                        <div className="mcq-header">
                          <div>
                            <strong>Opciones (marca 1 buena y 3 malas)</strong>
                            <p className="helper-text">
                              Puedes generar 1 buena + 3 malas automáticamente y editar cada una.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => generarUnaBuenaYTresMalas(preg)}
                            className="primary-btn"
                          >
                            Generar 1 buena + 3 malas
                          </button>
                        </div>

                        <div className="options-list">
                          {(preg.opciones || []).map((op, iOp) => (
                            <div
                              key={op.id}
                              className={`option-row ${op.esCorrecta ? "option-correct" : "option-wrong"}`}
                            >
                              <label className="radio-inline">
                                <input
                                  type="radio"
                                  name={`correcta-${preg.id}`}
                                  checked={Boolean(op.esCorrecta)}
                                  onChange={() => marcarOpcionCorrecta(preg.id, op.id)}
                                />
                                <span>{op.esCorrecta ? "Buena" : "Mala"}</span>
                              </label>
                              <input
                                type="text"
                                value={op.texto}
                                onChange={(e) =>
                                  cambiarTextoOpcion(preg.id, op.id, e.target.value)
                                }
                                placeholder={`Opción ${iOp + 1}`}
                                className="text-input"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="editor-bottom-actions">
              <button type="button" onClick={agregarPregunta} className="primary-btn">
                + Agregar pregunta
              </button>
              <button
                type="button"
                onClick={agregarBloqueTexto}
                className="secondary-btn"
              >
                + Agregar texto / sección
              </button>
              <button
                type="button"
                onClick={() => setVista("alumno")}
                className="secondary-btn"
              >
                Ver como alumno
              </button>
              <button
                type="button"
                onClick={() => setFormulario(PLANTILLA_INICIAL)}
                className="danger-btn"
              >
                Restaurar base
              </button>
            </div>
          </div>
        )}

        {vista === "alumno" && (
          <form onSubmit={enviarFormulario} className="form-container">
            <header className="institution-header">
              <div className="institution-top-bar">
                {formulario.logoUrl && (
                  <div className="institution-logo-box">
                    <img
                      src={formulario.logoUrl}
                      alt="Logo institución"
                      className="institution-logo-img"
                    />
                  </div>
                )}
                <div>
                  <h2 className="institution-name">{formulario.nombreInstitucion}</h2>
                  <h1 className="form-title">{formulario.titulo}</h1>
                  <p className="form-description">{formulario.indicaciones}</p>
                </div>
              </div>
            </header>

            <section className="student-info-card">
              <h3 className="section-title">Datos del alumno</h3>
              <div className="student-fields-grid">
                <label className="field-label">
                  Nombre completo{" "}
                  {formulario.obligatorios.nombre && <span className="req-star">*</span>}
                  <input
                    type="text"
                    value={alumno.nombre}
                    onChange={(e) => setAlumno({ ...alumno, nombre: e.target.value })}
                    required={formulario.obligatorios.nombre}
                    placeholder="Ej. María Elena López"
                    className="text-input"
                  />
                </label>

                <label className="field-label">
                  Grado{" "}
                  {formulario.obligatorios.grado && <span className="req-star">*</span>}
                  <input
                    type="text"
                    value={alumno.grado}
                    onChange={(e) => setAlumno({ ...alumno, grado: e.target.value })}
                    required={formulario.obligatorios.grado}
                    placeholder="Ej. 7.º Grado"
                    className="text-input"
                  />
                </label>

                <label className="field-label">
                  Sección{" "}
                  {formulario.obligatorios.seccion && <span className="req-star">*</span>}
                  <input
                    type="text"
                    value={alumno.seccion}
                    onChange={(e) => setAlumno({ ...alumno, seccion: e.target.value })}
                    required={formulario.obligatorios.seccion}
                    placeholder='Ej. "A"'
                    className="text-input"
                  />
                </label>
              </div>
            </section>

            <div className="questions-stack">
              {formulario.preguntas.map((preg, idx) => {
                if (preg.tipo === "bloque_texto") {
                  return (
                    <section key={preg.id} className="student-info-card">
                      <h3 className="section-title">{preg.enunciado}</h3>
                      {preg.recurso?.url && preg.recurso?.tipo === "imagen" && (
                        <div className="media-preview">
                          <img
                            src={preg.recurso.url}
                            alt="Recurso de sección"
                            className="preview-img"
                          />
                        </div>
                      )}
                      {preg.recurso?.url && preg.recurso?.tipo === "video" && (
                        <div className="media-preview">
                          <iframe
                            src={convertirVideoEmbed(preg.recurso.url)}
                            title="Video de sección"
                            className="preview-video-frame"
                            allowFullScreen
                          />
                        </div>
                      )}
                    </section>
                  );
                }

                const respActual = respuestas[preg.id];
                return (
                  <section key={preg.id} className="student-question-card">
                    <div className="question-top-row">
                      <span className="question-badge">Pregunta {idx + 1}</span>
                      <span className="points-pill">{preg.puntos} pts</span>
                    </div>

                    <h3 className="student-question-prompt">{preg.enunciado}</h3>

                    {preg.recurso?.url && preg.recurso?.tipo === "imagen" && (
                      <div className="media-preview">
                        <img
                          src={preg.recurso.url}
                          alt="Recurso de pregunta"
                          className="preview-img"
                        />
                      </div>
                    )}

                    {preg.recurso?.url && preg.recurso?.tipo === "video" && (
                      <div className="media-preview">
                        <iframe
                          src={convertirVideoEmbed(preg.recurso.url)}
                          title="Video de pregunta"
                          className="preview-video-frame"
                          allowFullScreen
                        />
                      </div>
                    )}

                    {preg.tipo === "respuesta_corta" && (
                      <input
                        type="text"
                        value={respActual || ""}
                        onChange={(e) =>
                          setRespuestas({ ...respuestas, [preg.id]: e.target.value })
                        }
                        required
                        placeholder="Escribe tu respuesta..."
                        className="text-input"
                      />
                    )}

                    {preg.tipo === "respuesta_larga" && (
                      <textarea
                        rows="4"
                        value={respActual || ""}
                        onChange={(e) =>
                          setRespuestas({ ...respuestas, [preg.id]: e.target.value })
                        }
                        required
                        placeholder="Escribe tu respuesta detallada..."
                        className="textarea-input"
                      />
                    )}

                    {preg.tipo === "opcion_multiple" && (
                      <div className="student-options-list">
                        {(preg.opciones || []).map((op) => (
                          <label key={op.id} className="student-option-item">
                            <input
                              type="radio"
                              name={`resp-${preg.id}`}
                              checked={respActual === op.id}
                              onChange={() =>
                                setRespuestas({ ...respuestas, [preg.id]: op.id })
                              }
                              required
                            />
                            <span>{op.texto}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {preg.tipo === "entrega_archivo" && (
                      <div className="student-upload-box">
                        <label className="upload-btn">
                          Subir foto, captura, video o archivo
                          <input
                            type="file"
                            accept="image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt"
                            onChange={(ev) =>
                              subirArchivoDataUrl(ev, (dataUrl, archivo) =>
                                setRespuestas({
                                  ...respuestas,
                                  [preg.id]: {
                                    ...(respActual || {}),
                                    nombreArchivo: archivo.name,
                                    tipoArchivo: archivo.type,
                                    dataUrl,
                                  },
                                })
                              )
                            }
                            hidden
                          />
                        </label>
                        <input
                          type="text"
                          value={respActual?.enlaceVideo || ""}
                          onChange={(e) =>
                            setRespuestas({
                              ...respuestas,
                              [preg.id]: {
                                ...(respActual || {}),
                                enlaceVideo: e.target.value,
                              },
                            })
                          }
                          placeholder="O pega enlace de tu video (opcional)"
                          className="text-input"
                        />
                        {respActual?.nombreArchivo && (
                          <div className="file-attached-info">
                            Archivo adjunto: <strong>{respActual.nombreArchivo}</strong>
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
                Enviar formulario
              </button>
            </div>
          </form>
        )}

        {vista === "resultados" && (
          <div className="results-container">
            {ultimaEntrega && evaluacionUltima && (
              <section className="student-result-card">
                <div className="result-header-row">
                  <div>
                    <span className="status-pill">Entrega enviada</span>
                    <h2 className="result-title">
                      {ultimaEntrega.alumno.nombre || "Estudiante"}
                    </h2>
                    <p className="section-subtitle">
                      Grado: <strong>{ultimaEntrega.alumno.grado || "—"}</strong> | Sección:{" "}
                      <strong>{ultimaEntrega.alumno.seccion || "—"}</strong>
                    </p>
                  </div>
                  <div className="score-box">
                    <div className="score-main">
                      {evaluacionUltima.totalGanado} / {evaluacionUltima.totalMaximo} pts
                    </div>
                    <div className="score-sub">
                      Auto: {evaluacionUltima.puntosAuto}/{evaluacionUltima.maxAuto} pts
                    </div>
                  </div>
                </div>

                <div className="review-list">
                  {evaluacionUltima.detalle
                    .filter((item) => !item.esBloqueTexto)
                    .map((item) => (
                      <div key={item.preguntaId} className="review-item">
                        <div className="review-item-top">
                          <strong>
                            P{item.numero}: {item.enunciado}
                          </strong>
                          <span className="points-pill">
                            {item.esAutomatica
                              ? `${item.ganado}/${item.maximo} pts`
                              : item.revisada
                                ? `${item.ganado}/${item.maximo} pts`
                                : `Pendiente (${item.maximo} pts)`}
                          </span>
                        </div>
                        <p className="review-answer">Respuesta: {item.textoRespuesta}</p>
                      </div>
                    ))}
                </div>
              </section>
            )}

            <section className="teacher-results-card">
              <div className="result-header-row">
                <div>
                  <h2 className="result-title">Historial de entregas (Docente)</h2>
                  <p className="section-subtitle">
                    Filtra por grado o sección, califica abiertas y exporta CSV.
                  </p>
                </div>

                {esDocente && (
                  <div className="filter-group">
                    <input
                      type="text"
                      value={filtroGrado}
                      onChange={(e) => setFiltroGrado(e.target.value)}
                      placeholder="Grado..."
                      className="text-input compact-input"
                    />
                    <input
                      type="text"
                      value={filtroSeccion}
                      onChange={(e) => setFiltroSeccion(e.target.value)}
                      placeholder="Sección..."
                      className="text-input compact-input"
                    />
                    <button
                      type="button"
                      onClick={exportarCsv}
                      className="primary-btn compact-btn"
                    >
                      Exportar CSV
                    </button>
                  </div>
                )}
              </div>

              {!esDocente ? (
                <div className="locked-box">
                  Ingresa tu clave docente arriba para ver y calificar todas las entregas.
                </div>
              ) : entregasFiltradas.length === 0 ? (
                <p className="empty-state">No hay entregas registradas aún.</p>
              ) : (
                <div className="submissions-stack">
                  {entregasFiltradas.map((ent) => {
                    const ev = evaluarEntrega(
                      formulario.preguntas,
                      ent.respuestas,
                      ent.notasManuales
                    );
                    return (
                      <article key={ent.id} className="submission-card">
                        <div className="submission-top">
                          <div>
                            <h4>{ent.alumno.nombre || "Sin nombre"}</h4>
                            <span className="meta-line">
                              Grado: {ent.alumno.grado || "—"} • Sección:{" "}
                              {ent.alumno.seccion || "—"} • {ent.fecha}
                            </span>
                          </div>
                          <span className="score-badge">
                            Total: {ev.totalGanado} / {ev.totalMaximo} pts
                          </span>
                        </div>

                        <div className="submission-details">
                          {ev.detalle
                            .filter((item) => !item.esBloqueTexto)
                            .map((item) => (
                              <div key={item.preguntaId} className="submission-q-row">
                                <div className="submission-q-text">
                                  <strong>
                                    P{item.numero}: {item.enunciado}
                                  </strong>
                                  <p>{item.textoRespuesta}</p>
                                  {item.tipo === "entrega_archivo" &&
                                    item.cruda?.dataUrl &&
                                    item.cruda?.tipoArchivo?.startsWith("image/") && (
                                      <img
                                        src={item.cruda.dataUrl}
                                        alt="Entrega del alumno"
                                        className="thumb-preview"
                                      />
                                    )}
                                  {item.tipo === "entrega_archivo" &&
                                    item.cruda?.dataUrl &&
                                    item.cruda?.tipoArchivo?.startsWith("video/") && (
                                      <video
                                        src={item.cruda.dataUrl}
                                        controls
                                        className="thumb-video"
                                      />
                                    )}
                                </div>

                                <div className="submission-grade-control">
                                  {item.esAutomatica ? (
                                    <span className={item.acierto ? "tag-ok" : "tag-bad"}>
                                      {item.ganado}/{item.maximo} pts
                                    </span>
                                  ) : (
                                    <label className="points-label">
                                      Nota:
                                      <input
                                        type="number"
                                        min="0"
                                        max={item.maximo}
                                        step="0.5"
                                        value={ent.notasManuales?.[item.preguntaId] ?? ""}
                                        onChange={(e) =>
                                          asignarNotaManual(
                                            ent.id,
                                            item.preguntaId,
                                            e.target.value
                                          )
                                        }
                                        className="points-input"
                                      />
                                      <span>/ {item.maximo}</span>
                                    </label>
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}