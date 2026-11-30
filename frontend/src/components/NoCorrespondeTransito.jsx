import { useState } from "react";

import api from "../api/api";

import "./NoCorrespondeTransito.css";

/*
|--------------------------------------------------------------------------
| "ESTE RECLAMO NO CORRESPONDE A TRÁNSITO"
|--------------------------------------------------------------------------
|
| Botón para el inspector (en la primera o segunda visita).
| Escribe el motivo, el reclamo pasa a Secretaría para
| darlo de baja en el sistema externo y su tarea termina.
|
| Secretaría puede devolverlo si sí es de Tránsito.
|
*/

const NoCorrespondeTransito = ({
  reclamoId,
  onInformado,
}) => {
  const [abierto, setAbierto] =
    useState(false);

  const [motivo, setMotivo] =
    useState("");

  const [enviando, setEnviando] =
    useState(false);

  const [error, setError] =
    useState("");

  const enviar = async () => {
    const texto = motivo.trim();

    if (!texto) {
      setError(
        "Escribí por qué el reclamo no corresponde a Tránsito."
      );
      return;
    }

    const confirmar = window.confirm(
      "¿Confirmás que este reclamo NO corresponde a Tránsito?\n\n" +
        "Pasa a Secretaría para darlo de baja en el sistema externo " +
        "y tu tarea termina acá."
    );

    if (!confirmar) {
      return;
    }

    try {
      setEnviando(true);
      setError("");

      const respuesta = await api.post(
        `/reclamos/${reclamoId}/derivar-fuera-competencia`,
        {
          informe: texto,
        }
      );

      window.alert(
        respuesta.data?.mensaje ||
          "Listo. El reclamo pasó a Secretaría."
      );

      if (onInformado) {
        onInformado();
      }
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          "No se pudo enviar el informe."
      );
    } finally {
      setEnviando(false);
    }
  };

  if (!abierto) {
    return (
      <button
        type="button"
        className="no-corresponde-abrir"
        onClick={() => {
          setAbierto(true);
          setError("");
        }}
      >
        🚫 Este reclamo no corresponde a Tránsito
      </button>
    );
  }

  return (
    <section className="no-corresponde-caja">
      <strong>
        🚫 No corresponde a Tránsito
      </strong>

      <p>
        Contá por qué. El reclamo pasa a Secretaría
        para darlo de baja en el sistema externo y tu
        tarea termina acá. Si Secretaría ve que sí es
        de Tránsito, lo devuelve.
      </p>

      <textarea
        value={motivo}
        onChange={(event) => {
          setMotivo(event.target.value);
          setError("");
        }}
        rows={4}
        maxLength={5000}
        disabled={enviando}
        placeholder="Ej.: Es un poste de luz caído, corresponde a Alumbrado Público."
      />

      {error && (
        <div
          className="no-corresponde-error"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="no-corresponde-botones">
        <button
          type="button"
          className="no-corresponde-enviar"
          onClick={enviar}
          disabled={
            enviando ||
            !motivo.trim()
          }
        >
          {enviando
            ? "Enviando..."
            : "Enviar a Secretaría"}
        </button>

        <button
          type="button"
          className="no-corresponde-cancelar"
          onClick={() => {
            setAbierto(false);
            setError("");
          }}
          disabled={enviando}
        >
          Cancelar
        </button>
      </div>
    </section>
  );
};

export default NoCorrespondeTransito;
