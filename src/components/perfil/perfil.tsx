import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import "./perfil.css";
import { jwtDecode } from "jwt-decode";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faApple, faPlaystation, faWindows, faXbox } from "@fortawesome/free-brands-svg-icons";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";

export default function Perfil() {
  const { id } = useParams();

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [favorites, setFavorites] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);

  const token = localStorage.getItem("token");
  const decoded: any = token ? jwtDecode(token) : null;

  // =========================
  // PERFIL
  // =========================
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch(
          `http://localhost:3001/api/profile/${id}`
        );

        if (!res.ok) throw new Error("Error al obtener perfil");

        const data = await res.json();
        setProfile(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [id]);

  // =========================
  // FAVORITOS DESDE BD + RAWG
  // =========================
  useEffect(() => {
    const loadFavorites = async () => {
      if (!decoded?.id) return;

      try {
        const res = await fetch(
          `http://localhost:3001/api/favorites/${decoded.id}`
        );

        const data = await res.json();

        const enriched = await Promise.all(
          data.map(async (fav: any) => {
            const res = await fetch(
              `https://api.rawg.io/api/games/${fav.game_api_id}?key=${
                import.meta.env.VITE_RAWG_KEY
              }`
            );

            const game = await res.json();

            return {
              id: game.id,
              name: game.name,
              cover: game.background_image,
            };
          })
        );

        setFavorites(enriched);
      } catch (err) {
        console.error(err);
      }
    };

    loadFavorites();
  }, [decoded?.id]);

  // =========================
  // BUSCADOR MODAL
  // =========================
  useEffect(() => {
    if (query.length < 2) return;

    const search = async () => {
      const res = await fetch(
        `https://api.rawg.io/api/games?key=${
          import.meta.env.VITE_RAWG_KEY
        }&search=${query}`
      );

      const data = await res.json();

      setResults(
        data.results
          .slice(0, 10) // 👈 aquí limitas a 10 juegos
          .map((g: any) => ({
            id: g.id,
            name: g.name,
            cover: g.background_image,
          }))
      );
    };

    search();
  }, [query]);

  // =========================
  // AÑADIR FAVORITO
  // =========================
  const addFavorite = async (game: any) => {
    if (favorites.length >= 5) {
      alert("Max 5 favorite games");
      return;
    }

    const res = await fetch("http://localhost:3001/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: decoded.id,
        game_api_id: game.id,
      }),
    });

    if (res.ok) {
      setModalOpen(false);
      setQuery("");
      setResults([]);

      // recargar desde BD
      const refresh = await fetch(
        `http://localhost:3001/api/favorites/${decoded.id}`
      );

      const data = await refresh.json();

      const enriched = await Promise.all(
        data.map(async (fav: any) => {
          const res = await fetch(
            `https://api.rawg.io/api/games/${fav.game_api_id}?key=${
              import.meta.env.VITE_RAWG_KEY
            }`
          );

          const game = await res.json();

          return {
            id: game.id,
            name: game.name,
            cover: game.background_image,
          };
        })
      );

      setFavorites(enriched);
    }
  };

  // =========================
  // UI STATES
  // =========================
  if (loading) return <div>Cargando...</div>;
  if (!profile) return <div>No encontrado</div>;

  // =========================
  // RENDER
  // =========================
  return (
    <div className="pagina-perfil">
      <div className="contenedor-perfil">

        {/* SUPERIOR */}
        <div className="bloque-superior-perfil">

          <div className="zona-avatar-perfil">
            <img
              src={profile.avatar || "/avatar.png"}
              className="avatar-perfil"
              alt="avatar"
            />
          </div>

          <div className="zona-info-perfil">

            <div className="cabecera-perfil">
              <p className="nombre-usuario-perfil">
                {profile.nickName}
              </p>

              <p className="fecha-registro-perfil">
                Joined{" "}
                {new Date(profile.created_at).toLocaleDateString()}
              </p>
            </div>

            <div className="zona-editar-perfil">
              <button className="editar-perfil">
                Edit profile
              </button>
            </div>

            <div className="estadisticas-perfil">
              <button className="estadistica">
                <span className="numero-estadistica">0</span>
                <span className="texto-estadistica">Games</span>
              </button>

              <button className="estadistica">
                <span className="numero-estadistica">0</span>
                <span className="texto-estadistica">Reviews</span>
              </button>

              <button className="estadistica">
                <span className="numero-estadistica">
                  {favorites.length}
                </span>
                <span className="texto-estadistica">
                  Wishlist
                </span>
              </button>
            </div>

          </div>
        </div>

        {/* INFERIOR */}
        <div className="bloque-inferior-perfil">

          <div className="seccion-favoritos-perfil">
            <h2 className="seccion-titulo">Favorite Games</h2>

            <div className="grid-favoritos">

              {favorites.map((game: any) => (
                <Link
                  to={`/game/${game.id}`}
                  key={game.id}
                  className="card-favorito"
                >
                  <img src={game.cover} alt={game.name} />
                </Link>
              ))}

              {Array.from({ length: 5 - favorites.length }).map(
                (_, i) => (
                  <button
                    key={i}
                    className="slot-favorito"
                    onClick={() => setModalOpen(true)}
                  >
                    +
                  </button>
                )
              )}

            </div>
          </div>

          <div className="seccion-wishlist-perfil">
            <h2 className="seccion-titulo">Wishlist</h2>
            <span className="seccion-null">
              No games in wishlist yet
            </span>
          </div>

          <div className="seccion-actividad-perfil">
            <h2 className="seccion-titulo">Recent Activity</h2>
            <span className="seccion-null">
              No recent activity yet
            </span>
          </div>

        </div>
      </div>

      {/* MODAL */}
      {modalOpen && (
        <div
          className="modal-overlay"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="modal-contenido"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Add favorite game</h2>

            <div className="buscador-contenedor">
              <div className="buscador-wrapper">

                <input
                  type="text"
                  placeholder="Search among 899.267 games..."
                  className="buscador-modal"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowResults(true);
                  }}
                  onBlur={() => setTimeout(() => setShowResults(false), 200)}
                  onFocus={() => query.length > 1 && setShowResults(true)}
                />

                {showResults && results.length > 0 && (
                  <ul className="buscador-resultados">
                  {results.map((game) => (
                      <Link to={`/game/${game.id}`} className="buscador-item" key={game.id}>
                        <img
                          src={game.cover || "/placeholder.jpg"}
                          alt={game.name}
                          className="buscador-thumb"
                        />
                        <div className="buscador-game-rigth">
                          <div className="game-platforms-buscador">
                            {game.parent_platforms?.map((p: { platform: { slug: string; id: number } }) => {
                              switch (p.platform.slug) {
                                case "pc":
                                  return <FontAwesomeIcon key={p.platform.id} icon={faWindows} className="platform-icon" />;
                                case "playstation":
                                  return <FontAwesomeIcon key={p.platform.id} icon={faPlaystation} className="platform-icon" />;
                                case "xbox":
                                  return <FontAwesomeIcon key={p.platform.id} icon={faXbox} className="platform-icon" />;
                                case "ios":
                                  return <FontAwesomeIcon key={p.platform.id} icon={faApple} className="platform-icon" />;
                                default:
                                  return null;
                              }
                            })}
                          </div>
                          <span className="buscador-title">{game.name}</span>
                        </div>
                      </Link>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}