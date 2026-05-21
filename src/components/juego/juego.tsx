import { useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faWindows,
  faPlaystation,
  faXbox,
  faApple,
} from "@fortawesome/free-brands-svg-icons";

import {
  faChevronLeft,
  faChevronRight,
  faMinus,
  faPlus,
  faStar,
} from "@fortawesome/free-solid-svg-icons";

import { jwtDecode } from "jwt-decode";

import "./juego.css";

export default function Juego() {
  const { id } = useParams();

  const [game, setGame] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [screenshots, setScreenshots] = useState<any[]>([]);
  const [indiceSeleccionado, setIndiceSeleccionado] =
    useState<number | null>(null);

  const [descripcionAbierta, setDescripcionAbierta] = useState(false);

  const [wishlist, setWishlist] = useState<number[]>([]);

  const [popupOpen, setPopupOpen] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [comment, setComment] = useState("");

  const galeriaRef = useRef<HTMLDivElement>(null);

  const sliderRef = useRef<HTMLInputElement>(null);
  const sliderValueRef = useRef<HTMLDivElement>(null);

  // =========================
  // FETCH GAME
  // =========================

  useEffect(() => {
    const fetchGame = async () => {
      try {
        // juego
        const res = await fetch(
          `https://api.rawg.io/api/games/${id}?key=${
            import.meta.env.VITE_RAWG_KEY
          }`
        );

        const data = await res.json();

        // trailer
        const resMovies = await fetch(
          `https://api.rawg.io/api/games/${id}/movies?key=${
            import.meta.env.VITE_RAWG_KEY
          }`
        );

        const moviesData = await resMovies.json();

        // screenshots
        const resShots = await fetch(
          `https://api.rawg.io/api/games/${id}/screenshots?key=${
            import.meta.env.VITE_RAWG_KEY
          }`
        );

        const shotsData = await resShots.json();

        setGame({
          ...data,
          movies: moviesData.results || [],
        });

        setScreenshots(shotsData.results || []);
      } catch (error) {
        console.error("Error cargando juego:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchGame();
  }, [id]);

  // =========================
  // SYNC WISHLIST
  // =========================

  useEffect(() => {
    const syncWishlist = async () => {
      const token = localStorage.getItem("token");

      if (!token) return;

      try {
        const decoded: any = jwtDecode(token);

        const res = await fetch(
          `http://localhost:3001/api/wishlist/${decoded.id}`
        );

        if (res.ok) {
          const ids = await res.json();
          setWishlist(ids);
        }
      } catch (err) {
        console.error(err);
      }
    };

    syncWishlist();
  }, []);

  // =========================
  // CARRUSEL
  // =========================

  const scrollLeft = () => {
    galeriaRef.current?.scrollBy({
      left: -300,
      behavior: "smooth",
    });
  };

  const scrollRight = () => {
    galeriaRef.current?.scrollBy({
      left: 300,
      behavior: "smooth",
    });
  };

  // =========================
  // MODAL GALERÍA
  // =========================

  const imagenActual =
    indiceSeleccionado !== null
      ? screenshots[indiceSeleccionado]
      : null;

  const siguiente = () => {
    if (indiceSeleccionado === null) return;

    setIndiceSeleccionado((prev) => {
      if (prev === null) return 0;

      return prev === screenshots.length - 1
        ? 0
        : prev + 1;
    });
  };

  const anterior = () => {
    if (indiceSeleccionado === null) return;

    setIndiceSeleccionado((prev) => {
      if (prev === null) return 0;

      return prev === 0
        ? screenshots.length - 1
        : prev - 1;
    });
  };

  // =========================
  // RATING
  // =========================

  const openRatingPopup = () => {
    setPopupOpen(true);
    setUserRating(0);
    setComment("");

    setTimeout(() => {
      updateSliderColor(0);
      updateSliderValuePosition();
    }, 0);
  };

  const updateSliderColor = (value: number) => {
    const percent = value / 100;

    let color;

    if (percent < 0.5) {
      const t = percent / 0.5;

      color = `rgb(
        ${Math.round(244 + t * (245 - 244))},
        ${Math.round(67 + t * (182 - 67))},
        ${Math.round(54 + t * (9 - 54))}
      )`;
    } else {
      const t = (percent - 0.5) / 0.5;

      color = `rgb(
        ${Math.round(245 + t * (76 - 245))},
        ${Math.round(182 + t * (175 - 182))},
        ${Math.round(9 + t * (80 - 9))}
      )`;
    }

    sliderRef.current?.style.setProperty(
      "--thumb-color",
      color
    );
  };

  const updateSliderValuePosition = () => {
    if (!sliderRef.current || !sliderValueRef.current) return;

    const slider = sliderRef.current;
    const valueDiv = sliderValueRef.current;

    const min = Number(slider.min);
    const max = Number(slider.max);
    const value = Number(slider.value);

    const percent = (value - min) / (max - min);

    const sliderWidth = slider.offsetWidth;
    const thumbWidth = 20;

    const left = percent * (sliderWidth - thumbWidth);

    valueDiv.style.left = `${left}px`;
  };

  const submitRating = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      alert("Debes iniciar sesión");
      return;
    }

    try {
      const decoded: any = jwtDecode(token);

      const res = await fetch(
        "http://localhost:3001/api/game-ratings",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_id: decoded.id,
            game_api_id: game.id,
            rating: userRating,
            comment: comment || null,
          }),
        }
      );

      const data = await res.json();

      if (res.ok) {
        setPopupOpen(false);
        alert("¡Rating enviado!");
      } else {
        alert(data.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // =========================
  // WISHLIST
  // =========================

  const toggleWishlist = async (gameId: number) => {
    const token = localStorage.getItem("token");

    if (!token) {
      alert("Debes iniciar sesión");
      return;
    }

    try {
      const decoded: any = jwtDecode(token);

      const isInWishlist = wishlist.includes(gameId);

      const res = await fetch(
        "http://localhost:3001/api/wishlist",
        {
          method: isInWishlist ? "DELETE" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_id: decoded.id,
            game_api_id: gameId,
          }),
        }
      );

      if (res.ok) {
        if (isInWishlist) {
          setWishlist((prev) =>
            prev.filter((id) => id !== gameId)
          );
        } else {
          setWishlist((prev) => [...prev, gameId]);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // =========================
  // LOADING
  // =========================

  if (loading)
    return <div className="game-loading">Cargando juego...</div>;

  if (!game)
    return <div className="game-error">No se encontró el juego.</div>;

  // =========================
  // RENDER
  // =========================

  return (
    <div
      className="pagina-juego"
      style={{
        backgroundImage: `url(${game.background_image})`,
      }}
    >
      <div className="capa-oscura" />

      <div className="contenedor-juego">
        {/* IZQUIERDA */}
        <div className="lado-izquierdo">
          <img
            src={game.background_image}
            alt={game.name}
            className="portada-juego"
          />
        </div>

        {/* DERECHA */}
        <div className="lado-derecho">
          <div className="contenedor-titulo">
            <h1 className="titulo-juego">{game.name}</h1>

            <p className="fecha-generos">
              {game.released} ·{" "}
              {game.genres?.map((g: any) => g.name).join(", ")}
            </p>
          </div>

          <div className="contenedor-desarrollador">
            <p className="desarrollador">
              {game.developers?.[0]?.name || "Desconocido"}
            </p>

            <div className="plataformas">
              {game.parent_platforms?.map(
                (p: {
                  platform: {
                    slug: string;
                    id: number;
                  };
                }) => {
                  switch (p.platform.slug) {
                    case "pc":
                      return (
                        <FontAwesomeIcon
                          key={p.platform.id}
                          icon={faWindows}
                          className="platform-icon"
                        />
                      );

                    case "playstation":
                      return (
                        <FontAwesomeIcon
                          key={p.platform.id}
                          icon={faPlaystation}
                          className="platform-icon"
                        />
                      );

                    case "xbox":
                      return (
                        <FontAwesomeIcon
                          key={p.platform.id}
                          icon={faXbox}
                          className="platform-icon"
                        />
                      );

                    case "ios":
                      return (
                        <FontAwesomeIcon
                          key={p.platform.id}
                          icon={faApple}
                          className="platform-icon"
                        />
                      );

                    default:
                      return null;
                  }
                }
              )}
            </div>
          </div>

          {/* BOTONES */}
          <div className="div-puntuacion-botones">
            <button
              className={`puntuacion ${
                Math.round(game.rating * 20) < 50
                  ? "rating-red"
                  : Math.round(game.rating * 20) < 70
                  ? "rating-yellow"
                  : "rating-green"
              }`}
            >
              {Math.round(game.rating * 20)}
            </button>

            <button
              className="boton-usuario"
              onClick={(e) => {
                e.preventDefault();
                openRatingPopup();
              }}
            >
              <FontAwesomeIcon icon={faStar} />
            </button>

            <button
              className={`boton-usuario ${
                wishlist.includes(game.id)
                  ? "active-wishlist"
                  : ""
              }`}
              onClick={(e) => {
                e.preventDefault();
                toggleWishlist(game.id);
              }}
            >
              <FontAwesomeIcon
                icon={
                  wishlist.includes(game.id)
                    ? faMinus
                    : faPlus
                }
              />
            </button>
          </div>

          {/* DESCRIPCIÓN */}
          <p className="descripcion-juego">
            {game.description_raw}
          </p>

          {game.description_raw?.length > 200 && (
            <button
              className="ver-mas"
              onClick={() =>
                setDescripcionAbierta(true)
              }
            >
              View more
            </button>
          )}
        </div>
      </div>

      {/* TRAILER */}
      {game.movies?.length > 0 && (
        <div className="seccion-trailer">
          <h2>Trailer</h2>

          <video
            controls
            src={game.movies[0].data.max}
          />
        </div>
      )}

      {/* GALERÍA */}
      <div className="seccion-galeria">
        <h2>Screenshots</h2>

        {screenshots.length > 0 && (
          <div className="contenedor-carrusel-galeria">
            <button
              className="carousel-btn left"
              onClick={scrollLeft}
            >
              <FontAwesomeIcon icon={faChevronLeft} />
            </button>

            <div
              className="galeria-carrusel"
              ref={galeriaRef}
            >
              {screenshots.map((s: any) => (
                <img
                  key={s.id}
                  src={s.image}
                  alt="captura del juego"
                  className="captura"
                  onClick={() =>
                    setIndiceSeleccionado(
                      screenshots.findIndex(
                        (img) => img.id === s.id
                      )
                    )
                  }
                />
              ))}
            </div>

            <button
              className="carousel-btn right"
              onClick={scrollRight}
            >
              <FontAwesomeIcon icon={faChevronRight} />
            </button>
          </div>
        )}
      </div>

      {/* MODAL GALERÍA */}
      {indiceSeleccionado !== null &&
        imagenActual && (
          <div
            className="modal-overlay"
            onClick={() =>
              setIndiceSeleccionado(null)
            }
          >
            <div
              className="modal-contenido"
              onClick={(e) =>
                e.stopPropagation()
              }
            >
              <button
                className="modal-btn left"
                onClick={anterior}
              >
                <FontAwesomeIcon
                  icon={faChevronLeft}
                />
              </button>

              <img
                src={imagenActual.image}
                alt="captura grande"
                className="modal-imagen"
              />

              <button
                className="modal-btn right"
                onClick={siguiente}
              >
                <FontAwesomeIcon
                  icon={faChevronRight}
                />
              </button>
            </div>
          </div>
        )}

      {/* MODAL DESCRIPCIÓN */}
      {descripcionAbierta && (
        <div
          className="modal-overlay"
          onClick={() =>
            setDescripcionAbierta(false)
          }
        >
          <div
            className="modal-descripcion"
            onClick={(e) =>
              e.stopPropagation()
            }
          >
            <div>
              <h2>{game.name}</h2>

              <p>{game.description_raw}</p>
            </div>

            <div className="div-portada-juego-modal">
              <img
                src={game.background_image}
                alt={game.name}
                className="portada-juego-modal"
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL RATING */}
      {popupOpen && (
        <div
          className="popup-overlay"
          onClick={() => setPopupOpen(false)}
        >
          <div
            className="popup"
            onClick={(e) =>
              e.stopPropagation()
            }
          >
            <button
              className="popup-close"
              onClick={() =>
                setPopupOpen(false)
              }
            >
              ✕
            </button>

            <h3>Rate {game.name}</h3>

            <div className="rating-slider">
              <input
                ref={sliderRef}
                type="range"
                min={0}
                max={100}
                value={userRating}
                onChange={(e) => {
                  const val = Number(
                    e.target.value
                  );

                  setUserRating(val);

                  updateSliderColor(val);
                  updateSliderValuePosition();
                }}
              />

              <div
                className="slider-value"
                ref={sliderValueRef}
              >
                {userRating}
              </div>
            </div>

            <textarea
              className="comment-input"
              placeholder="Comment (optional)"
              rows={3}
              value={comment}
              onChange={(e) =>
                setComment(e.target.value)
              }
            />

            <div className="popup-buttons">
              <button onClick={submitRating}>
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}