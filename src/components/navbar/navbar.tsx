import { Link } from "react-router-dom";
import "./Navbar.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { faWindows, faPlaystation, faXbox, faApple } from "@fortawesome/free-brands-svg-icons";
import { useState, useEffect } from "react";
import { searchAll, searchGames } from "../../api/rawg";
import { jwtDecode } from "jwt-decode";

interface SearchGame {
  id: number;
  name: string;
  cover: string | null;
  parent_platforms: any;
}


export default function Navbar() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchGame[]>([]);
  const [showResults, setShowResults] = useState(false);

  //buscador juegos/usuarios
  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      return;
    }

    const fetchData = async () => {
      const data = await searchAll(query);

      setResults([...data.users, ...data.games]);
    };

    fetchData();
  }, [query]);


  const token = localStorage.getItem("token");
  let userId = "";

  if (token) {
    const decoded: any = jwtDecode(token);
    userId = decoded.id;
  }

  return (
    <nav className="navbar">
      <Link to="/home">
        <img src="/logoDibujoBlanco.png" alt="Logo" className="logo-navbar" />
      </Link>

      <div className="navbar-search">
        <div className="search-wrapper">
          <FontAwesomeIcon icon={faMagnifyingGlass} className="search-icon" />

          <input
            type="text"
            placeholder="Search among 899,267 games and users..."
            className="search-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowResults(true);
            }}
            onBlur={() => setTimeout(() => setShowResults(false), 200)}
            onFocus={() => query.length > 1 && setShowResults(true)}
          />

          {showResults && results.length > 0 && (
            <ul className="search-results">
              {results.map((item: any) => {

                // =========================
                // USER
                // =========================
                if (item.type === "user") {
                  return (
                    <Link
                      to={`/profile/${item.id}`}
                      className="search-item"
                      key={`user-${item.id}`}
                    >
                      <img
                        src={item.avatar || "/avatarNoPerfil.png"}
                        alt={item.name}
                        className="search-thumb"
                      />

                      <div className="search-game-rigth">
                        <span className="search-title">{item.name}</span>
                      </div>
                    </Link>
                  );
                }

                // =========================
                // GAME (RAWG)
                // =========================
                return (
                  <Link
                    to={`/game/${item.id}`}
                    className="search-item"
                    key={`game-${item.id}`}
                  >
                    <img
                      src={item.cover || "/placeholder.jpg"}
                      alt={item.name}
                      className="search-thumb"
                    />

                    <div className="search-game-rigth">
                      <div className="game-platforms-search">
                        {item.parent_platforms?.map((p: any) => {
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
                        })}
                      </div>

                      <span className="search-title">{item.name}</span>
                    </div>
                  </Link>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <ul className="navbar-links">
        <li><Link to="/home">Home</Link></li>
        <li><Link to="/games">Games</Link></li>
        <li><Link to={`/profile/${userId}`}>Profile</Link></li>
      </ul>
    </nav>
  );
}
