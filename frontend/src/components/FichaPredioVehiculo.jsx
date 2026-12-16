import {
  useEffect,
  useMemo,
  useState,
} from "react";

import api from "../api/api";
import { useNavigate } from "react-router-dom";

import IngresoPredioForm from "./IngresoPredioForm";
import EgresoPredioForm from "./EgresoPredioForm";
import FotosReclamo from "./FotosReclamo";
import FotoUploader from "./FotoUploader";

import {
  useAuth,
} from "../context/AuthContext";

import "./FichaPredioVehiculo.css";

const FichaPredioVehiculo = ({
  item,
  onVolver,
  onActualizado,
}) => {
  const { rol } = useAuth();

  const navigate = useNavigate();

  // Pueden abrir el expediente completo desde el predio
  // (solo para verlo).
  const puedeVerExpediente = [
    "superadmin",
    "administrador",
    "director",
    "jefe_guardia",
    "secretaria_reclamos",
    "secretaria_predio",
  ].includes(rol);


const [recibiendoTraslado, setRecibiendoTraslado] =
  useState(false);

const [errorTraslado, setErrorTraslado] =
  useState("");

const [precintoTraslado, setPrecintoTraslado] =
  useState("");

  const [seguimiento, setSeguimiento] =
    useState(null);



  const [
    cargandoSeguimiento,
    setCargandoSeguimiento,
  ] = useState(false);

  const [
    errorSeguimiento,
    setErrorSeguimiento,
  ] = useState("");

  const vehiculo =
    item?.vehiculo ||
    item?.Vehiculo ||
    item ||
    {};

  const reclamo =
    item?.reclamo ||
    item?.Reclamo ||
    vehiculo?.reclamo ||
    vehiculo?.Reclamo ||
    null;

  const remocionOriginal =
    item?.remocion ||
    item?.Remocion ||
    vehiculo?.remocion ||
    vehiculo?.Remocion ||
    null;

  const ingresoPredio =
    item?.ingresoPredio ||
    item?.IngresoPredio ||
    (
      item?.predioId &&
      item?.vehiculoId
        ? item
        : null
    );

  const predio =
    item?.predio ||
    item?.Predio ||
    ingresoPredio?.predio ||
    ingresoPredio?.Predio ||
    null;

  const esPendiente =
    !ingresoPredio;

    const esTrasladoPredio =
  item?.origen === "TRASLADO_PREDIO";

const traslado =
  item?.traslado || null;

  const puedeGestionarPredio =
    ["administrador", "superadmin"].includes(rol) ||
    rol === "secretaria_predio";

    const coincidenciasBusqueda =
  item?.coincidenciasBusqueda ||
  item?.ingresoPredio
    ?.coincidenciasBusqueda ||
  item?.IngresoPredio
    ?.coincidenciasBusqueda ||
  [];

  useEffect(() => {
    const cargarSeguimiento =
      async () => {
        if (!reclamo?.id) {
          return;
        }

        try {
          setCargandoSeguimiento(
            true
          );

          setErrorSeguimiento(
            ""
          );

          const respuesta =
            await api.get(
              `/seguimiento-reclamo/${reclamo.id}`
            );

          setSeguimiento(
            respuesta.data || null
          );
        } catch (error) {
          console.error(
            "Error cargando seguimiento para recepción:",
            error
          );

          setErrorSeguimiento(
            "No se pudo cargar el inventario realizado por el inspector."
          );
        } finally {
          setCargandoSeguimiento(
            false
          );
        }
      };

    cargarSeguimiento();
  }, [reclamo?.id]);

  const remocion =
    useMemo(() => {
      const remociones =
        seguimiento?.remociones ||
        [];

      if (
        remocionOriginal?.id
      ) {
        const encontrada =
          remociones.find(
            (actual) =>
              Number(actual.id) ===
              Number(
                remocionOriginal.id
              )
          );

        if (encontrada) {
          return {
            ...remocionOriginal,
            ...encontrada,
          };
        }
      }

      return (
        remocionOriginal ||
        remociones[0] ||
        null
      );
    }, [
      seguimiento,
      remocionOriginal,
    ]);

  const inventario =
    useMemo(() => {
      if (
        remocion?.inventario
      ) {
        return remocion.inventario;
      }

      if (
        remocion
          ?.InventarioVehiculo
      ) {
        return (
          remocion
            .InventarioVehiculo
        );
      }

      const inventarios =
        seguimiento?.inventarios ||
        [];

      if (
        remocion?.inventarioId
      ) {
        const encontrado =
          inventarios.find(
            (actual) =>
              Number(actual.id) ===
              Number(
                remocion
                  .inventarioId
              )
          );

        if (encontrado) {
          return encontrado;
        }
      }

      const porVehiculo =
        inventarios.find(
          (actual) =>
            Number(
              actual.vehiculoId
            ) ===
            Number(
              vehiculo.id
            )
        );

      return (
        porVehiculo ||
        null
      );
    }, [
      remocion,
      seguimiento,
      vehiculo.id,
    ]);

  const itemsInventario =
    useMemo(
      () =>
        convertirInventario(
          inventario?.detalle
        ),
      [inventario]
    );
    const confirmarRecepcionTraslado =
  async () => {
    if (!traslado?.id) {
      setErrorTraslado(
        "No se pudo identificar el traslado."
      );
      return;
    }

    const precinto =
  precintoTraslado.trim();

if (!precinto) {
  setErrorTraslado(
    "Debe ingresar el número de precinto."
  );
  return;
}

    const confirmar = window.confirm(
      `¿Confirmar que el vehículo Nº ${
        vehiculo.numeroInterno ||
        vehiculo.id
      } fue recibido en ${
        item?.predioDestino?.nombre ||
        "este predio"
      }?`
    );

    if (!confirmar) {
      return;
    }

    try {
      setRecibiendoTraslado(true);
      setErrorTraslado("");

     await api.post(
  `/predios/traslados/${traslado.id}/recibir`,
  {
    posicion: precinto,
  }
);

      await onActualizado();
    } catch (error) {
      console.error(
        "Error recibiendo traslado:",
        error
      );

      setErrorTraslado(
        error.response?.data?.mensaje ||
        "No se pudo recibir el traslado."
      );
    } finally {
      setRecibiendoTraslado(false);
    }
  };

  return (
    <div className="ficha-predio">
      <button
        type="button"
        className="ficha-volver"
        onClick={onVolver}
      >
        ← Volver al predio
      </button>

      {puedeVerExpediente && reclamo?.id && (
        <div style={{ marginBottom: "20px" }}>
          <button
            type="button"
            onClick={() =>
              navigate(`/reclamos/${reclamo.id}`)
            }
            style={{
              padding: "12px 20px",
              backgroundColor: "#1e40af",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: "600",
              fontSize: "15px",
              cursor: "pointer",
            }}
          >
            📄 Ver expediente completo
          </button>
        </div>
      )}
      <section className="ficha-cabecera">
        <div className="ficha-identificacion">
          <span>
            VEHÍCULO INTERNO
          </span>

          <h1>
            Nº{" "}
            {vehiculo.numeroInterno ||
              vehiculo.id}
          </h1>

          <strong>
            {vehiculo.dominio ||
              "SIN DOMINIO VISIBLE"}
          </strong>
        </div>

        <div className="ficha-datos">
          <Dato
            titulo="Marca / modelo"
            valor={
              [
                vehiculo.marca,
                vehiculo.modelo,
              ]
                .filter(Boolean)
                .join(" ") ||
              "—"
            }
          />

          <Dato
            titulo="Color"
            valor={
              vehiculo.color ||
              "—"
            }
          />

          <Dato
            titulo="Reclamo / expediente"
            valor={
              reclamo?.numeroReclamo ? (
                puedeVerExpediente &&
                reclamo?.id ? (
                  <button
                    type="button"
                    className="ficha-link-expediente"
                    onClick={() =>
                      navigate(
                        `/reclamos/${reclamo.id}`
                      )
                    }
                    title="Abrir el expediente completo"
                  >
                    #{reclamo.numeroReclamo} ↗
                  </button>
                ) : (
                  `#${reclamo.numeroReclamo}`
                )
              ) : (
                "—"
              )
            }
          />

          <Dato
            titulo="Estado"
            valor={formatearEstado(
              vehiculo.estadoActual
            )}
          />

          {remocion?.destino && (
            <Dato
              titulo="Destino"
              valor={
                remocion.destino
              }
            />
          )}

          {ingresoPredio && (
            <>
              <Dato
                titulo="Predio"
                valor={
                  predio?.nombre ||
                  "—"
                }
              />

              <Dato
                titulo="Sector"
                valor={
                  ingresoPredio.sector ||
                  "—"
                }
              />

              <Dato
                titulo="Nº / Precinto"
                valor={
                  ingresoPredio.posicion ||
                  "—"
                }
              />
            </>
          )}
        </div>
   

            </section>

      {coincidenciasBusqueda.length > 0 && (
        <section className="ficha-coincidencias">
          <div className="ficha-coincidencias-titulo">
            🔎 Coincidencia de búsqueda
          </div>

          <div className="ficha-coincidencias-lista">
            {coincidenciasBusqueda.map(
              (coincidencia, index) => (
                <div
                  className="ficha-coincidencia"
                  key={`${coincidencia.tipo}-${coincidencia.valor}-${index}`}
                >
                  <span>
                    {coincidencia.etiqueta}
                  </span>

                  <strong>
                    {coincidencia.valor}
                  </strong>
                </div>
              )
            )}
          </div>
        </section>
      )}


      {esPendiente && (
        <div className="ficha-aviso-pendiente">
          <span>
            🚛
          </span>

          <div>
           <strong>
  En traslado hacia{" "}
  {remocion?.destino ||
    "el predio"}
</strong>

<p>
  El inspector ya registró la
  remoción. El vehículo todavía
  no fue recibido oficialmente
  en el predio.
</p>
          </div>
        </div>
      )}

      <section className="ficha-evidencia">
        <div className="ficha-seccion-titulo">
          <div>
            <span>
              EVIDENCIA DEL PREDIO
            </span>

            <h2>
             Fotos del vehículo en el predio
            </h2>
          </div>

       <div className="ficha-evidencia-badge">
  Máximo 1 foto
</div>
        </div>

    <p className="ficha-ayuda">
  Estas fotografías muestran el estado
  del vehículo dentro del predio municipal.
</p>

{/* FOTO TOMADA POR EL INSPECTOR DURANTE LA REMOCIÓN */}
{reclamo?.id && remocion?.id && (
  <>
    <div className="ficha-seccion-titulo">
      <div>
        <span>
          EVIDENCIA DE LA REMOCIÓN
        </span>

        <h2>
          Foto al momento del retiro
        </h2>
      </div>
    </div>

    <p className="ficha-ayuda">
      Fotografía tomada por el inspector
      cuando el vehículo fue retirado.
    </p>

<FotosReclamo
  reclamoId={reclamo.id}
  tipoReferencia="REMOCION"
  referenciaId={vehiculo.id}
  permitirSubir={false}
  maxFotos={1}
/>
  </>
)}


{/* FOTO TOMADA CUANDO EL VEHÍCULO LLEGA AL PREDIO */}
{reclamo?.id && ingresoPredio?.id ? (
  <>
    <div className="ficha-seccion-titulo">
      <div>
        <span>
          EVIDENCIA DEL PREDIO
        </span>

        <h2>
          Foto al recibir el vehículo
        </h2>
      </div>
    </div>

    <FotosReclamo
      reclamoId={reclamo.id}
      tipoReferencia="INGRESO_PREDIO"
      referenciaId={ingresoPredio.id}
      permitirSubir={puedeGestionarPredio}
      permitirAdjuntar
      maxFotos={1}
    />
  </>
) : reclamo?.id &&
  puedeGestionarPredio &&
  !esTrasladoPredio ? (
  <>
    {/* TODAVÍA PENDIENTE: la foto se puede sacar
        ya, al recibirlo. Se guarda con una
        referencia provisoria y, al confirmar
        el ingreso, queda pegada a ese ingreso. */}
    <div className="ficha-seccion-titulo">
      <div>
        <span>
          AL RECIBIRLO EN EL PREDIO
        </span>

        <h2>
          📷 Foto al recibir el vehículo
        </h2>
      </div>
    </div>

    <p className="ficha-ayuda">
      Sacala o adjuntala ahora. Queda
      guardada y se suma al ingreso
      cuando lo confirmes abajo.
    </p>

    <FotosReclamo
      reclamoId={reclamo.id}
      tipoReferencia="INGRESO_PREDIO"
      referenciaTemporal={`INGRESO_VEHICULO_${vehiculo.id}`}
      permitirSubir
      permitirAdjuntar
      maxFotos={1}
    />
  </>
) : (
  <div className="ficha-sin-datos">
    El vehículo todavía no fue ingresado al predio.
  </div>
)}
      </section>

      <section className="ficha-inventario">
        <div className="ficha-seccion-titulo">
          <div>
            <span>
              INVENTARIO DEL INSPECTOR
            </span>

            <h2>
              Estado al momento del retiro
            </h2>
          </div>
        </div>

        <p className="ficha-ayuda">
          Revisá especialmente los elementos
          marcados como presentes, faltantes
          o dañados antes de confirmar la
          recepción.
        </p>

        {cargandoSeguimiento && (
          <div className="ficha-sin-datos">
            Cargando inventario...
          </div>
        )}

        {!cargandoSeguimiento &&
          errorSeguimiento && (
          <div className="ficha-error">
            {errorSeguimiento}
          </div>
        )}

        {!cargandoSeguimiento &&
          !errorSeguimiento &&
          inventario && (
          <>
            {itemsInventario.length >
            0 ? (
              <div className="inventario-recepcion-lista">
                {itemsInventario.map(
                  (
                    inventarioItem,
                    index
                  ) => (
                    <InventarioItem
                      key={`${inventarioItem.clave}-${index}`}
                      item={
                        inventarioItem
                      }
                    />
                  )
                )}
              </div>
            ) : (
              <div className="ficha-sin-datos">
                El inventario está
                registrado, pero no tiene
                elementos para mostrar.
              </div>
            )}

            {inventario.observaciones && (
              <div className="inventario-recepcion-observaciones">
                <span>
                  Observaciones del inspector
                </span>

                <p>
                  {
                    inventario
                      .observaciones
                  }
                </p>
              </div>
            )}
          </>
        )}

        {!cargandoSeguimiento &&
          !errorSeguimiento &&
          !inventario && (
          <div className="ficha-sin-datos">
            No se encontró un inventario
            asociado a esta remoción.
          </div>
        )}
      </section>

      <section className="ficha-gestion">
        {esPendiente ? (
          puedeGestionarPredio ? (
            <>
              <div className="ficha-seccion-titulo">
                <div>
                  <span>
                    RECEPCIÓN DEL VEHÍCULO
                  </span>

                  <h2>
                    Registrar ingreso
                  </h2>
                </div>
              </div>

              <p className="ficha-ayuda">
                Después de revisar las
                fotos y el inventario,
                indicá si el vehículo llegó
                en las mismas condiciones.
              </p>

    {esTrasladoPredio ? (
  <div className="ficha-solo-lectura">
    <span>
      TRASLADO ENTRE PREDIOS
    </span>

    <h2>
      Recibir vehículo
    </h2>

    <p>
      Este vehículo fue trasladado desde{" "}
      <strong>
        {item?.predioOrigen?.nombre ||
          "otro predio"}
      </strong>
      {" "}hacia{" "}
      <strong>
        {item?.predioDestino?.nombre ||
          "este predio"}
      </strong>.
    </p>

    {traslado?.numeroOficio && (
      <p>
        Oficio:{" "}
        <strong>
          {traslado.numeroOficio}
        </strong>
      </p>
    )}

   <div
  style={{
    marginTop: "16px",
    marginBottom: "16px",
  }}
>
  <label
    style={{
      display: "block",
      marginBottom: "6px",
      fontWeight: "600",
    }}
  >
    Número de precinto *
  </label>

  <input
    type="text"
    value={precintoTraslado}
    onChange={(e) =>
      setPrecintoTraslado(
        e.target.value
      )
    }
    placeholder="Ej: 125"
    inputMode="numeric"
    style={{
      width: "100%",
      minHeight: "48px",
      fontSize: "16px",
      padding: "10px 12px",
      boxSizing: "border-box",
    }}
  />

  <small
    style={{
      display: "block",
      marginTop: "6px",
    }}
  >
    Indica la ubicación / posición del
    vehículo dentro del predio.
  </small>
</div>

{errorTraslado && (
  <div className="ficha-error">
    {errorTraslado}
  </div>
)}

<button
  type="button"
  className="traslado-recepcion-boton"
  onClick={
    confirmarRecepcionTraslado
  }
  disabled={recibiendoTraslado}
>
  {recibiendoTraslado
    ? "Recibiendo..."
    : "✓ Confirmar recepción"}
</button>
  </div>
) : reclamo ? (
  <IngresoPredioForm
    reclamo={reclamo}
    vehiculo={vehiculo}
    remocion={remocion}
    predio={predio}
    onGuardado={
      onActualizado
    }
  />
) : (
  <div className="ficha-error">
    No se pudo determinar el
    reclamo asociado al vehículo.
  </div>
)}
            </>
          ) : (
            <SoloLecturaPendiente
              remocion={remocion}
            />
          )
        ) : puedeGestionarPredio ? (
          <>
            <div className="ficha-seccion-titulo">
              <div>
                <span>
                  MOVIMIENTO DEL VEHÍCULO
                </span>

                <h2>
                  Salida / entrega del vehículo
                </h2>
              </div>
            </div>

            {reclamo ? (
              <EgresoPredioForm
                reclamo={reclamo}
                vehiculo={vehiculo}
                ingresoPredio={
                  ingresoPredio
                }
                onGuardado={
                  onActualizado
                }
              />
            ) : (
              <div className="ficha-error">
                No se pudo determinar el
                reclamo asociado.
              </div>
            )}
          </>
        ) : (
          <SoloLecturaEnPredio
            ingresoPredio={
              ingresoPredio
            }
            predio={predio}
          />
        )}
      </section>
    </div>
  );
};

const Dato = ({
  titulo,
  valor,
}) => (
  <div className="ficha-dato">
    <span>
      {titulo}
    </span>

    <strong>
      {valor}
    </strong>
  </div>
);

const InventarioItem = ({
  item,
}) => {
  const valor =
    String(
      item.valor ?? ""
    )
      .trim()
      .toUpperCase();

  let clase =
    "normal";

  let texto =
    textoValorInventario(
      item.valor
    );

  if (
    valor === "PRESENTE" ||
    valor === "BUENO" ||
    item.valor === true ||
    item.valor === "true"
  ) {
    clase = "presente";
  }

  if (
    valor === "FALTANTE" ||
    valor === "MALO" ||
    item.valor === false ||
    item.valor === "false"
  ) {
    clase = "faltante";
  }

  if (
    valor === "DAÑADO" ||
    valor === "DANADO" ||
    valor === "REGULAR"
  ) {
    clase = "danado";
  }

  return (
    <div
      className={`inventario-recepcion-item ${clase}`}
    >
      <div className="inventario-recepcion-icono">
        {clase ===
        "presente"
          ? "✓"
          : clase ===
              "faltante"
            ? "✕"
            : clase ===
                "danado"
              ? "!"
              : "•"}
      </div>

      <div className="inventario-recepcion-contenido">
        <strong>
          {item.clave}
        </strong>

        <span>
          {texto}
        </span>
      </div>
    </div>
  );
};

const SoloLecturaPendiente = ({
  remocion,
}) => (
  <div className="ficha-solo-lectura">
    <span>
      ESTADO DEL VEHÍCULO
    </span>

    <h2>
      Pendiente de recepción
    </h2>

    <p>
      El personal del predio todavía
      no confirmó el ingreso.
    </p>

    {remocion?.destino && (
      <div>
        <small>
          DESTINO INFORMADO
        </small>

        <strong>
          {remocion.destino}
        </strong>
      </div>
    )}
  </div>
);

const SoloLecturaEnPredio = ({
  ingresoPredio,
  predio,
}) => (
  <div className="ficha-solo-lectura">
    <span>
      UBICACIÓN ACTUAL
    </span>

    <h2>
      Vehículo en predio
    </h2>

    <p>
      El vehículo fue recibido
      correctamente.
    </p>

    <div className="ficha-datos">
      <Dato
        titulo="Predio"
        valor={
          predio?.nombre ||
          "—"
        }
      />

      <Dato
        titulo="Sector"
        valor={
          ingresoPredio?.sector ||
          "—"
        }
      />

      <Dato
        titulo="Nº / Posición"
        valor={
          ingresoPredio?.posicion ||
          "—"
        }
      />
    </div>
  </div>
);

const convertirInventario = (
  detalle
) => {
  if (
    detalle === null ||
    detalle === undefined ||
    detalle === ""
  ) {
    return [];
  }

  let procesado =
    detalle;

  for (
    let intento = 0;
    intento < 2;
    intento += 1
  ) {
    if (
      typeof procesado !==
      "string"
    ) {
      break;
    }

    const texto =
      procesado.trim();

    const pareceJson =
      (
        texto.startsWith("{") &&
        texto.endsWith("}")
      ) ||
      (
        texto.startsWith("[") &&
        texto.endsWith("]")
      );

    if (!pareceJson) {
      break;
    }

    try {
      procesado =
        JSON.parse(texto);
    } catch {
      break;
    }
  }

  if (
    Array.isArray(procesado)
  ) {
    return procesado.map(
      (valor, index) => ({
        clave:
          `Ítem ${index + 1}`,
        valor,
      })
    );
  }

  if (
    typeof procesado !==
      "object" ||
    procesado === null
  ) {
    return [
      {
        clave: "Detalle",
        valor: procesado,
      },
    ];
  }

  const resultado = [];

  const recorrer = (
    objeto,
    prefijo = ""
  ) => {
    Object.entries(
      objeto
    ).forEach(
      ([clave, valor]) => {
        const nombreClave =
          formatearClave(
            clave
          );

        const nombre =
          prefijo
            ? `${prefijo} · ${nombreClave}`
            : nombreClave;

        if (
          valor &&
          typeof valor ===
            "object" &&
          !Array.isArray(
            valor
          )
        ) {
          recorrer(
            valor,
            nombre
          );

          return;
        }

        resultado.push({
          clave: nombre,
          valor,
        });
      }
    );
  };

  recorrer(procesado);

  return resultado;
};

const formatearClave = (
  clave
) =>
  String(clave || "")
    .replace(
      /([a-z])([A-Z])/g,
      "$1 $2"
    )
    .replace(
      /_/g,
      " "
    )
    .replace(
      /\b\w/g,
      (letra) =>
        letra.toUpperCase()
    );

const textoValorInventario = (
  valor
) => {
  if (
    valor === true ||
    valor === "true"
  ) {
    return "PRESENTE";
  }

  if (
    valor === false ||
    valor === "false"
  ) {
    return "FALTANTE";
  }

  if (
    valor === null ||
    valor === undefined ||
    valor === ""
  ) {
    return "—";
  }

  if (Array.isArray(valor)) {
    return valor.join(", ");
  }

  const texto =
    String(valor)
      .trim()
      .toUpperCase();

  switch (texto) {
    case "PRESENTE":
      return "PRESENTE";

    case "FALTANTE":
      return "FALTANTE";

    case "DAÑADO":
    case "DANADO":
      return "DAÑADO";

    case "BUENO":
      return "BUENO";

    case "REGULAR":
      return "REGULAR";

    case "MALO":
      return "MALO";

    default:
      return String(valor);
  }
};

const formatearEstado = (
  estado
) => {
  const nombres = {
    EN_VIA_PUBLICA:
      "En vía pública",

    EMPLAZADO:
      "Emplazado",

    PENDIENTE_REMOCION:
      "Pendiente de remoción",

    REMOVIDO:
      "Removido",

    PENDIENTE_INGRESO_PREDIO:
      "Pendiente de ingreso",

    EN_PREDIO:
      "En predio",

    EGRESADO:
      "Entregado / egresado",
  };

  return (
    nombres[estado] ||
    estado ||
    "—"
  );
};

export default FichaPredioVehiculo;