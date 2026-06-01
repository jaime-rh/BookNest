import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import "./perfil.css";
import { jwtDecode } from "jwt-decode";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faApple, faPlaystation, faWindows, faXbox } from "@fortawesome/free-brands-svg-icons";
import { faMinus } from "@fortawesome/free-solid-svg-icons";
import { faComment } from "@fortawesome/free-solid-svg-icons";

export default function Perfil() {
  const { id } = useParams();
  const token = localStorage.getItem("token");
  const decoded: any = token ? jwtDecode(token) : null;

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [favorites, setFavorites] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [wishlistModalOpen, setWishlistModalOpen] = useState(false);
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [rating, setRating] = useState<any[]>([]);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [ratingCount, setRatingCount] = useState(0);
  const isOwnProfile = decoded?.id === Number(id);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followers, setFollowers] = useState<any[]>([]);
  const [followersCount, setFollowersCount] = useState(0);
  const [followersModalOpen, setFollowersModalOpen] = useState(false);
  const [followings, setFollowings] = useState<any[]>([]);
  const [followingCount, setFollowingCount] = useState(0);
  const [followingModalOpen, setFollowingModalOpen] = useState(false);
  const [commentRatingModalOpen, setCommentRatingModalOpen] = useState(false);
  const [selectedRating, setSelectedRating] = useState<any | null>(null);
  const [socialActivity, setSocialActivity] = useState<any[]>([]);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editData, setEditData] = useState({
      nickName: "",
      birthdate: "",
      password: "",
      confirmPassword: "",
      description: "",
      avatar: null as File | null,
  });

  const MAX_VISIBLE = 20;
  const MAX_VISIBLE_RATING = 9;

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
  // ESTADO ACTIVIDAD SOCIAL
  // =========================
  useEffect(() => {
    const loadSocialActivity = async () => {
      if (!id) return;

      try {
       const res = await fetch(
          `http://localhost:3001/api/followers/social-activity/${id}`
        );

        if (!res.ok) {
          console.error("Error API social-activity");
          setSocialActivity([]);
          return;
        }

        const data = await res.json().catch(() => []);
        setSocialActivity(Array.isArray(data) ? data : []);

      } catch (err) {
        console.error(err);
      }
    };

    loadSocialActivity();
  }, [id]);

  // =========================
  // ESTADO DE FOLLOWS
  // =========================
  useEffect(() => {
    if (!decoded?.id || !id) return;

    const loadFollowData = async () => {
      try {
        const res = await fetch(
          `http://localhost:3001/api/followers/status/${id}?viewer=${decoded.id}`
        );

        const data = await res.json();

        setIsFollowing(data.isFollowing);
        setFollowersCount(data.followersCount);
        setFollowingCount(data.followingCount);
      } catch (err) {
        console.error(err);
      }
    };

    loadFollowData();
  }, [id, decoded?.id]);

  // =========================
  // FOLLOWERS DESDE BD
  // =========================
  useEffect(() => {
    const loadFollowers = async () => {
      if (!id) return;

      try {
        const res = await fetch(
          `http://localhost:3001/api/followers/list/followers/${id}`
        );

        const data = await res.json();

        setFollowers(data); // asumimos [{id, nickName, avatar}]
      } catch (err) {
        console.error(err);
      }
    };

    loadFollowers();
  }, [id]);

   // =========================
  // FOLLOWINGS DESDE BD
  // =========================
  useEffect(() => {
    const loadFollowings = async () => {
      if (!id) return;

      try {
        const res = await fetch(
          `http://localhost:3001/api/followers/list/following/${id}`
        );

        const data = await res.json();

        setFollowings(data); // asumimos [{id, nickName, avatar}]
      } catch (err) {
        console.error(err);
      }
    };

    loadFollowings();
  }, [id]);

  // =========================
  // FAVORITOS DESDE BD + RAWG
  // =========================
  useEffect(() => {
    const loadFavorites = async () => {
      if (!id) return;

      try {
        const res = await fetch(
          `http://localhost:3001/api/favorites/${id}`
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
  }, [id]);


  // =========================
  // GET DE WISHLIST DESDE BD
  // =========================
  useEffect(() => {
    const loadWishlist = async () => {
      if (!id) return;

      try {
        const res = await fetch(
          `http://localhost:3001/api/wishlist/${id}`
        );

        const data = await res.json();

        setWishlistCount(data.count);

        const enriched = await Promise.all(
          data.items.map(async (item: { gameId: number; added_at: string }) => {
            const res = await fetch(
              `https://api.rawg.io/api/games/${item.gameId}?key=${
                import.meta.env.VITE_RAWG_KEY
              }`
            );

            const game = await res.json();

            return {
              id: game.id,
              name: game.name,
              cover: game.background_image,
              added_at: item.added_at,
            };
          })
        );

        setWishlist(enriched);
      } catch (err) {
        console.error(err);
      }
    };

    loadWishlist();
  }, [id]);

  // =========================
  // GET DE RATINGS DESDE BD
  // =========================
  useEffect(() => {
    const loadRatings = async () => {
      if (!id) return;

      try {
        const res = await fetch(
          `http://localhost:3001/api/game-ratings/${id}`
        );

        const ratings = await res.json();

        setRatingCount(ratings.count);

        const enriched = await Promise.all(
          ratings.items.map(async (rating: any) => {
            const res = await fetch(
              `https://api.rawg.io/api/games/${rating.gameId}?key=${
                import.meta.env.VITE_RAWG_KEY
              }`
            );

            const game = await res.json();

            return {
              type: "rating",                
              gameId: game.id,              
              gameName: game.name,          
              cover: game.background_image,
              rating: rating.rating,
              comment: rating.comment,
              created_at: rating.created_at,
            };
          })
        );

        setRating(enriched); 
      } catch (err) {
        console.error("Error cargando ratings:", err);
      }
    };

    loadRatings();
  }, [id]);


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
          .slice(0, 10) // limite de 10 juegos
          .map((g: any) => ({
            id: g.id,
            name: g.name,
            cover: g.background_image,
            parent_platforms: g.parent_platforms,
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
  // ELIMINAR FAVORITO
  // =========================
  const removeFavorite = async (gameId: number) => {
    try {
      await fetch("http://localhost:3001/api/favorites", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: decoded.id,
          game_api_id: gameId,
        }),
      });

      setFavorites((prev) =>
        prev.filter((g) => g.id !== gameId)
      );

    } catch (err) {
      console.error(err);
    }
  };

  // =========================
  // ELIMINAR RATING
  // =========================
  const removeRating = async (gameId: number) => {
    try {
      await fetch("http://localhost:3001/api/game-ratings", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: decoded.id,
          game_api_id: gameId,
        }),
      });

      setRating((prev) =>
        prev.filter((g) => g.gameId !== gameId)
      );

    } catch (err) {
      console.error(err);
    }
  };

  const toggleWishlist = async (gameId: number) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const decoded: any = jwtDecode(token);
    const userId = decoded.id;

    const isInWishlist = wishlist.some((g) => g.id === gameId);

    try {
      const res = await fetch("http://localhost:3001/api/wishlist", {
        method: isInWishlist ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          game_api_id: gameId,
        }),
      });

      if (!res.ok) return;

      if (isInWishlist) {
        setWishlist((prev) => prev.filter((g) => g.id !== gameId));
      } else {
        // volver a cargar el juego desde RAWG
        const rawg = await fetch(
          `https://api.rawg.io/api/games/${gameId}?key=${import.meta.env.VITE_RAWG_KEY}`
        );
        const game = await rawg.json();

        setWishlist((prev) => [
          ...prev,
          {
            id: game.id,
            name: game.name,
            cover: game.background_image,
          },
        ]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // =========================
  // FUNCION SEGUIR/DEJAR DE SEGUIR
  // =========================
  const toggleFollow = async () => {
    try {
      const method = isFollowing ? "DELETE" : "POST";

      const res = await fetch("http://localhost:3001/api/followers", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          follower_id: decoded.id,
          following_id: id,
        }),
      });

      if (!res.ok) return;

      setIsFollowing(!isFollowing);

      setFollowersCount((prev) =>
        isFollowing ? prev - 1 : prev + 1
      );

    } catch (err) {
      console.error(err);
    }
  };

  const activity = [
    ...wishlist.map((item: any) => ({
      type: "wishlist",
      gameId: item.id,
      gameName: item.name,
      cover: item.cover,
      created_at: item.added_at,
    })),
    ...rating,
  ];

  const sortedActivity = activity
  .sort(
    (a, b) =>
      new Date(b.created_at).getTime() -
      new Date(a.created_at).getTime()
  )
  .slice(0, 10);

  const openEditModal = () => {
    setEditData({
      nickName: profile.nickName || "",
      birthdate: profile.birthdate
        ? profile.birthdate.split("T")[0]
        : "",
      password: "",
      confirmPassword: "",
      description: profile.description || "",
      avatar: profile.avatar || "",
    });

    setEditModalOpen(true);
  };

  const avatarPreview =
      editData.avatar instanceof File
        ? URL.createObjectURL(editData.avatar)
        : typeof editData.avatar === "string"
        ? editData.avatar
        : null;

  // =========================
  // UI STATES
  // =========================
  if (loading) return <div>Cargando...</div>;
  if (!profile) return <div>No encontrado</div>;

  // =========================
  // RENDER
  // =========================
  return (
    <div className="pagina-perfil" style={{ backgroundImage: `url(${profile.avatar || "/avatarNoPerfil.png"})` }}>
      <div className="capa-oscura" />
        <div className="contenedor-perfil">

          {/* SUPERIOR */}
          <div className="bloque-superior-perfil">

            <div className="zona-avatar-perfil">
              <img
                src={profile.avatar || "/avatarNoPerfil.png"}
                className="avatar-perfil"
                alt="avatar"
              />
            </div>

            <div className="zona-info-perfil">
              <div className="zona-info-perfil-arriba">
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
                    {isOwnProfile ? (
                      <button className="btn-perfil" onClick={openEditModal}>
                        Edit profile
                      </button>
                    ) : (
                      <button
                        className="btn-perfil"
                        onClick={toggleFollow}
                      >
                        {isFollowing ? "Unfollow" : "Follow"}
                      </button>
                    )}
                  </div>

                  <div className="estadisticas-perfil">

                    <button className="estadistica">
                      <span className="numero-estadistica">
                        {ratingCount}
                      </span>
                      <span className="texto-estadistica">Ratings</span>
                    </button>

                    <button className="estadistica" onClick={() => setWishlistModalOpen(true)}>
                      <span className="numero-estadistica">
                        {wishlistCount}
                      </span>
                      <span className="texto-estadistica">
                        Wishlist
                      </span>
                    </button>

                    <button className="estadistica"  onClick={() => setFollowingModalOpen(true)}>
                      <span className="numero-estadistica">
                        {followingCount}
                      </span>
                      <span className="texto-estadistica">Following</span>
                    </button>

                    <button className="estadistica" onClick={() => setFollowersModalOpen(true)}>
                      <span className="numero-estadistica">
                        {followersCount}
                      </span>
                      <span className="texto-estadistica">Followers</span>
                    </button>
                  </div>

                </div>
                <div className="zona-info-perfil-abajo">
                    <p className="desripcion">{profile.description}</p>
                </div>
              </div>
          </div>

          {/* INFERIOR */}
          <div className="bloque-inferior-perfil">

           <div className="seccion-favoritos-perfil">
            <h2 className="seccion-titulo">Favorite Games</h2>

            {/* SI HAY FAVORITOS O ES TU PERFIL */}
            {(favorites.length > 0 || isOwnProfile) ? (
              <div className="grid-favoritos">

                {favorites.map((game: any) => (
                  <div key={game.id} className="card-favorito">

                    {isOwnProfile && (
                      <button
                        className="eliminar-favorito"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          removeFavorite(game.id);
                        }}
                      >
                        ×
                      </button>
                    )}

                    <Link to={`/game/${game.id}`}>
                      <img src={game.cover} alt={game.name} />
                      <p className="nombre-favorito">{game.name}</p>
                    </Link>

                  </div>
                ))}

                {/* SLOTS VACÍOS */}
                {isOwnProfile &&
                  Array.from({ length: 5 - favorites.length }).map((_, i) => (
                    <button
                      key={`slot-${i}`}
                      className="slot-favorito"
                      onClick={() => setModalOpen(true)}
                    >
                      +
                    </button>
                  ))}

              </div>
            ) : (
              /* OTRO PERFIL SIN FAVORITOS */
              <span className="seccion-null">
                No favorite games yet
              </span>
            )}
          </div>

            <div className="seccion-rating-perfil">
              <h2 className="seccion-titulo">Ratings</h2>

              {rating.length === 0 ? (
                !isOwnProfile && (
                  <span className="seccion-null">
                    No rated games yet
                  </span>
                )
              ) : (
                <div className="grid-rating">

                  {rating.slice(0, MAX_VISIBLE_RATING).map((item: any) => (
                    <div key={item.gameId} className="card-rating">
                      <Link to={`/game/${item.gameId}`}>
                        <img src={item.cover} alt={item.gameName} />
                        <p className="nombre-rating">{item.gameName}</p>

                        <div className="actividad-rating">
                          <span
                            className={`game-rating-number ${
                              Math.round(item.rating) < 50
                                ? "rating-red"
                                : Math.round(item.rating) < 70
                                ? "rating-yellow"
                                : "rating-green"
                            }`}
                          >
                            {Math.round(item.rating)}
                          </span>
                          {item.comment && (
                            <button
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setCommentRatingModalOpen(true);
                                setSelectedRating(item);
                              }}
                              className="icono-comentario"
                            >
                              <FontAwesomeIcon icon={faComment} />
                            </button>
                          )}
                        </div>
                        {isOwnProfile && (
                          <button
                            className="eliminar-rating"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              removeRating(item.gameId);
                            }}
                          >
                            ×
                          </button>
                        )}
                      </Link>
                    </div>
                  ))}

                  {rating.length > MAX_VISIBLE_RATING && (
                    <button
                      className="card-rating ver-mas-rating"
                      onClick={() => setRatingModalOpen(true)}
                    >
                      +{rating.length - MAX_VISIBLE_RATING}
                    </button>
                  )}

                </div>
              )}
            </div>

            <div className="seccion-wishlist-perfil">
              <h2 className="seccion-titulo">Wishlist</h2>

              {wishlist.length === 0 ? (
                <span className="seccion-null">
                  No games in wishlist yet
                </span>
              ) : (
                <div className="grid-wishlist">

                  {wishlist.slice(0, MAX_VISIBLE).map((game) => (
                    <div key={game.id} className="card-wishlist">
                      <Link to={`/game/${game.id}`}>
                        {isOwnProfile && (
                          <button 
                              className="eliminar-wishlist"
                              onClick={(e) => {
                                e.preventDefault();
                                toggleWishlist(game.id);
                              }}
                          >
                                <FontAwesomeIcon icon={faMinus} />
                          </button>
                        )}
                        <img src={game.cover} alt={game.name} />
                        <p className="nombre-wishlist">{game.name}</p>
                      </Link>
                    </div>
                  ))}

                  {wishlist.length > MAX_VISIBLE && (
                    <button
                      className="card-wishlist ver-mas-wishlist"
                      onClick={() => setWishlistModalOpen(true)}
                    >
                      +{wishlist.length - MAX_VISIBLE}
                    </button>
                  )}

                </div>
              )}
            </div>

            <div className="seccion-actividad-perfil">
              <h2 className="seccion-titulo">Recent Activity</h2>

              {activity.length === 0 ? (
                <span className="seccion-null">
                  No recent activity yet
                </span>
              ) : (
                <div className="actividad">
                  <div className="grid-actividad">
                    {activity
                      .sort(
                        (a, b) =>
                          new Date(b.created_at).getTime() -
                          new Date(a.created_at).getTime()
                      )
                      .slice(0, 10)
                      .map((item) => (
                        <div
                          key={`${item.type}-${item.gameId}-${item.created_at}`}
                          className="card-actividad"
                        >
                          <Link to={`/game/${item.gameId}`}>
                            <img
                              src={item.cover}
                              alt={item.gameName}
                              className="actividad-cover"
                            />
                          </Link>
                          
                          <div className="actividad-info">

                            {item.type === "wishlist" && (
                              <p className="actividad-texto">
                                Added <span>{item.gameName}</span> to wishlist
                              </p>
                            )}

                            {item.type === "rating" && (
                              <>
                                <p className="actividad-texto">
                                  Ranked <span>{item.gameName}</span>
                                </p>

                                <div className="actividad-rating">
                                  <span
                                    className={`game-rating-number ${
                                      Math.round(item.rating) < 50
                                        ? "rating-red"
                                        : Math.round(item.rating) < 70
                                        ? "rating-yellow"
                                        : "rating-green"
                                    }`}
                                  >
                                    {Math.round(item.rating)}
                                  </span>
                                </div>
                              </>
                            )}

                            <span className="actividad-fecha">
                              {new Date(item.created_at).toLocaleString()}
                            </span>

                          </div>
                        </div>
                      ))}
                  </div>

                  <div className="actividad-social">
                    {socialActivity.length === 0 ? (
                      <span className="seccion-null">No social activity yet</span>
                    ) : (
                      socialActivity.map((item: any) => (
                        <div key={`${item.follower_id}-${item.following_id}-${item.created_at}`} className="card-actividad-social">
                          <div>
                              <p className="actividad-texto">
                                {item.type === "followed_you" && (
                                  <>
                                    <Link className="link-follow" to={`/profile/${item.follower_id}`}>
                                      {item.follower_name}
                                    </Link>{" "}
                                    followed {isOwnProfile ? "you" : profile.nickName}
                                  </>
                                )}

                                {item.type === "you_followed" && (
                                  <>
                                    {isOwnProfile ? "You are following" : `${profile.nickName} is following`}{" "}
                                      <Link className="link-follow" to={`/profile/${item.following_id}`}>
                                        {item.following_name}
                                      </Link>
                                  </>
                                )}
                              </p>

                              <span className="actividad-fecha">
                                {new Date(item.created_at).toLocaleString()}
                              </span>
                          </div>
                          <div>
                              <Link
                                to={`/profile/${
                                  item.type === "followed_you"
                                    ? item.follower_id
                                    : item.following_id
                                }`}
                              >
                                <img
                                  src={
                                    item.type === "followed_you"
                                      ? item.follower_avatar || "/avatarNoPerfil.png"
                                      : item.following_avatar || "/avatarNoPerfil.png"
                                  }
                                  className="avatar-perfil-actividad"
                                  alt="avatar"
                                />
                              </Link>
                          </div>

                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

      {/* MODAL VER WISHLIST */}
      {wishlistModalOpen && (
        <div className="modal-overlay" onClick={() => setWishlistModalOpen(false)}>
          <div className="modal-contenido" onClick={(e) => e.stopPropagation()}>

            <h2>Wishlist</h2>

            <div className="modal-grid-wishlist">
              {wishlist.map((game) => (
                <div key={game.id} className="modal-card-wishlist">
                  <Link to={`/game/${game.id}`}>
                    <button 
                          className="modal-eliminar-wishlist"
                          onClick={(e) => {
                            e.preventDefault();
                            toggleWishlist(game.id);
                          }}
                      >
                          <FontAwesomeIcon icon={faMinus} />
                      </button>
                    <img src={game.cover} alt={game.name} />
                    <p className="nombre-wishlist">{game.name}</p>
                  </Link>
                </div>
              ))}
            </div>

          </div>
        </div>
      )}

      {/* MODAL VER RATNGS */}
      {ratingModalOpen && (
        <div className="modal-overlay" onClick={() => setRatingModalOpen(false)}>
          <div className="modal-contenido" onClick={(e) => e.stopPropagation()}>

            <h2> Ratings </h2>

            <div className="modal-grid-rating">
              {rating.map((game) => (
                <div key={game.id} className="modal-card-rating">
                  <Link to={`/game/${game.id}`}>
                    {isOwnProfile && (
                      <button
                        className="eliminar-rating"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          removeRating(game.gameId);
                        }}
                      >
                        ×
                      </button>
                    )}
                    <img src={game.cover} alt={game.gameName} />
                    <p className="nombre-rating">{game.gameName}</p>
                  </Link>
                </div>
              ))}
            </div>

          </div>
        </div>
      )}

       {/* MODAL VER COMENTARIO RATNGS */}
      {commentRatingModalOpen && (
        <div className="modal-overlay" onClick={() => setCommentRatingModalOpen(false)}>
          <div className="modal-contenido" onClick={(e) => e.stopPropagation()}>

            <h2> Rating </h2>

            {selectedRating && (
              <div className="modal-rating">

                <div className="modal-left-rating">
                  <img
                    className="modal-img-rating"
                    src={selectedRating.cover}
                    alt={selectedRating.gameName}
                  />
                </div>

                <div className="modal-right-rating">
                  <h1 className="modal-nombre-rating">
                    {selectedRating.gameName}
                  </h1>

                  <span
                      className={`game-rating-number ${
                        Math.round(selectedRating.rating) < 50
                          ? "rating-red"
                        : Math.round(selectedRating.rating) < 70
                        ? "rating-yellow"
                        : "rating-green"
                      }`}
                  >
                      {Math.round(selectedRating.rating)}
                  </span>

                  {selectedRating.comment && (
                    <p className="rating-comment">
                      {selectedRating.comment}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL VER FOLLOWERS */}
      {followersModalOpen && (
        <div className="modal-overlay" onClick={() => setFollowersModalOpen(false)}>
          <div className="modal-contenido" onClick={(e) => e.stopPropagation()}>
            
            <h2>Followers</h2>

            {followers.length === 0 ? (
              <p>No followers yet</p>
            ) : (
              <div className="modal-grid-follow">
                {followers.map((user) => (
                  <div key={user.id} className="modal-card-follow">

                    <Link to={`/profile/${user.id}`}  onClick={() => setFollowersModalOpen(false)} className="usuario-link">
                      <img
                        src={user.avatar || "/avatarNoPerfil.png"}
                        alt={user.nickName}
                        className="modal-avatar"
                      />

                      <p className="nombre-follow">
                        {user.nickName}
                      </p>
                    </Link>

                  </div>
                ))}
              </div>
            )}

          </div>
        </div>
      )}

      {/* MODAL VER FOLLOWINGS */}
      {followingModalOpen && (
        <div className="modal-overlay" onClick={() => setFollowingModalOpen(false)}>
          <div className="modal-contenido" onClick={(e) => e.stopPropagation()}>
            
            <h2>Followings</h2>

            {followings.length === 0 ? (
              <p>No followings yet</p>
            ) : (
              <div className="modal-grid-follow">
                {followings.map((user) => (
                  <div key={user.id} className="modal-card-follow">

                    <Link to={`/profile/${user.id}`}  onClick={() => setFollowingModalOpen(false)} className="usuario-link">
                      <img
                        src={user.avatar || "/avatarNoPerfil.png"}
                        alt={user.nickName}
                        className="modal-avatar"
                      />

                      <p className="nombre-follow">
                        {user.nickName}
                      </p>
                    </Link>

                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL EDITAR PERFIL */}
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal-contenido" onClick={(e) => e.stopPropagation()}>
            
            <h2>Edit profile</h2>

            <div className="edit-form-arriba">
              <div className="nick-date">
                <input
                  type="text"
                  placeholder="Nickname"
                  value={editData.nickName}
                  onChange={(e) =>
                    setEditData({ ...editData, nickName: e.target.value })
                  }
                  className="form-input"
                />

                <input
                  type="date"
                  value={editData.birthdate}
                  onChange={(e) =>
                    setEditData({ ...editData, birthdate: e.target.value })
                  }
                  className="form-input"
                />
              </div>
              
              <div className="pass-confirm">
                <input
                  type="password"
                  placeholder="New password"
                  value={editData.password}
                  onChange={(e) =>
                    setEditData({ ...editData, password: e.target.value })
                  }
                  className="form-input"
                />

                <input
                  type="password"
                  placeholder="Confirm password"
                  value={editData.confirmPassword}
                  onChange={(e) =>
                    setEditData({ ...editData, confirmPassword: e.target.value })
                  }
                  className="form-input"
                />
              </div>

              <div className="descripcion-avatar">
                <textarea
                  placeholder="Description"
                  value={editData.description}
                  maxLength={208}
                  onChange={(e) =>
                    setEditData({
                      ...editData,
                      description: e.target.value.slice(0, 208),
                    })
                  }
                  className="form-input no-resize"
                />

                <label className="input-avatar">
                    Select profile image
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;

                        setEditData({
                          ...editData,
                          avatar: file,
                        });
                      }}
                    />
                </label>
              </div>
              {avatarPreview && (
                    <img
                      src={avatarPreview}
                      alt="preview"
                      className="avatar-preview"
                    />
              )}
            </div>

            <div className="edit-form-abajo">
              <button className="btn-perfil btn-editar" onClick={() => setEditModalOpen(false)}>
                Cancel
              </button>

              <button 
              className="btn-perfil btn-editar"
               onClick={async () => {
                if (editData.password !== editData.confirmPassword) {
                  alert("Passwords do not match");
                  return;
                }

                try {
                  const formData = new FormData();

                  formData.append("nickName", editData.nickName);
                  formData.append("birthdate", editData.birthdate);
                  formData.append("description", editData.description);
                  formData.append("password", editData.password);
                  formData.append("confirmPassword", editData.confirmPassword);

                  if (editData.avatar instanceof File) {
                    formData.append("avatar", editData.avatar);
                  }

                  const res = await fetch(`http://localhost:3001/api/profile/${id}`, {
                    method: "PUT",
                    body: formData,
                  });

                  if (!res.ok) {
                    throw new Error("Error updating profile");
                  }

                  const updated = await res.json();
                  setProfile(updated);
                  setEditModalOpen(false);

                  alert("Profile updated successfully");

                } catch (err) {
                  console.error(err);
                  alert("Something went wrong while updating the profile");
                }
              }}
              >
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}


      {/* MODAL AÑADIR JUEGO FAVORITO */}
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
                        <div
                          className="buscador-item"
                          key={game.id}
                          onClick={() => addFavorite(game)}
                        >
                          <img
                            src={game.cover || "/placeholder.jpg"}
                            alt={game.name}
                            className="buscador-thumb"
                          />

                          <div className="buscador-game-rigth">
                            <div className="plataformas-buscador">
                              {game.parent_platforms?.map(
                                (p: {
                                  platform: { slug: string; id: number };
                                }) => {
                                  switch (p.platform.slug) {
                                    case "pc":
                                      return (
                                        <FontAwesomeIcon
                                          key={p.platform.id}
                                          icon={faWindows}
                                          className="platforma-icon"
                                        />
                                      );

                                    case "playstation":
                                      return (
                                        <FontAwesomeIcon
                                          key={p.platform.id}
                                          icon={faPlaystation}
                                          className="platforma-icon"
                                        />
                                      );

                                    case "xbox":
                                      return (
                                        <FontAwesomeIcon
                                          key={p.platform.id}
                                          icon={faXbox}
                                          className="platforma-icon"
                                        />
                                      );

                                    case "ios":
                                      return (
                                        <FontAwesomeIcon
                                          key={p.platform.id}
                                          icon={faApple}
                                          className="platforma-icon"
                                        />
                                      );

                                    default:
                                      return null;
                                  }
                                }
                              )}
                            </div>

                            <span className="buscador-title">
                              {game.name}
                            </span>
                          </div>
                        </div>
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