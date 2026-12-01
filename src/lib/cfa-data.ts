export type Song = { name: string; source: string; lead: string; note: string; link?: string; lyrics?: string };
/** Returns the song link only when it is a safe http(s) URL. */
export function songLink(song: Song): string | null {
  const raw = (song.link ?? "").trim();
  if (!raw) return null;
  try { const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); return u.protocol === "https:" || u.protocol === "http:" ? u.href : null; } catch { return null; }
}
/** Returns the YouTube video id of the song link, or null when the link is missing or not a YouTube video. */
export function youtubeId(song: Song): string | null {
  const href = songLink(song);
  if (!href) return null;
  const url = new URL(href), host = url.hostname.replace(/^(www\.|m\.|music\.)/, ""), parts = url.pathname.split("/");
  let id: string | null | undefined = null;
  if (host === "youtu.be") id = parts[1];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") id = parts[1] === "watch" ? url.searchParams.get("v") : ["embed", "shorts", "live", "v"].includes(parts[1] ?? "") ? parts[2] : null;
  return id && /^[\w-]{6,20}$/.test(id) ? id : null;
}
export type Service = { roles: { name: string; person: string }[]; voces: string[]; sections: { title: string; songs: Song[] }[] };
export const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
export const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export function dateKey(date: Date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`; }
export function parseDate(key: string) { const [y=2026,m=1,d=1]=key.split("-").map(Number); return new Date(y,m-1,d); }
export function longDate(date: Date) { return `${DAYS[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]} ${date.getFullYear()}`; }
export function weekendDays(year: number, month: number) { return Array.from({length:new Date(year,month+1,0).getDate()},(_,i)=>new Date(year,month,i+1)).filter(d=>d.getDay()===0 || d.getDay()===6); }
export function serviceSongs(service: Service | undefined) { return service?.sections.flatMap(s=>s.songs).filter(s=>s.name) ?? []; }
export const defaults = {
  "church": "CFA ARTES CAACUPÉ",
  "defaultRoles": [
    {
      "name": "Teclado",
      "person": ""
    },
    {
      "name": "Guitarra Eléctrica",
      "person": ""
    },
    {
      "name": "Guitarra Acústica",
      "person": ""
    },
    {
      "name": "Batería",
      "person": ""
    },
    {
      "name": "Bajo",
      "person": ""
    },
    {
      "name": "Multimedia",
      "person": ""
    },
    {
      "name": "Redes",
      "person": ""
    },
    {
      "name": "Sonido",
      "person": ""
    }
  ],
  "defaultVoces": [
    "",
    "",
    ""
  ],
  "defaultSections": [
    {
      "title": "INICIO",
      "songs": []
    },
    {
      "title": "ALABANZAS",
      "songs": []
    },
    {
      "title": "ADORACIONES",
      "songs": []
    },
    {
      "title": "DIEZMOS Y OFRENDAS",
      "songs": []
    },
    {
      "title": "FINAL",
      "songs": []
    }
  ]
};
export const exampleServices: Record<string, Service> = {
  "2026-11-08": {
    "roles": [
      {
        "name": "Teclado",
        "person": "Track"
      },
      {
        "name": "Guitarra Eléctrica",
        "person": "Track"
      },
      {
        "name": "Guitarra Acústica",
        "person": "Rubén"
      },
      {
        "name": "Batería",
        "person": "Track"
      },
      {
        "name": "Bajo",
        "person": "Isaac"
      },
      {
        "name": "Multimedia",
        "person": "Yoel"
      },
      {
        "name": "Redes",
        "person": "Equipo Creativo"
      },
      {
        "name": "Sonido",
        "person": "Santiago"
      }
    ],
    "voces": [
      "Rubén",
      "Cecia",
      "Luz"
    ],
    "sections": [
      {
        "title": "INICIO",
        "songs": [
          {
            "name": "Júbilo",
            "source": "MSM",
            "lead": "Rubén",
            "note": ""
          }
        ]
      },
      {
        "title": "ALABANZAS",
        "songs": [
          {
            "name": "En ti",
            "source": "Cfa Music",
            "lead": "Cecia",
            "note": ""
          },
          {
            "name": "Hoy Danzo",
            "source": "Cfa Music",
            "lead": "Rubén",
            "note": ""
          },
          {
            "name": "No has perdido",
            "source": "Elevation Worship",
            "lead": "Cecia - Rubén",
            "note": ""
          }
        ]
      },
      {
        "title": "ADORACIONES",
        "songs": [
          {
            "name": "Como no voy a creer?",
            "source": "Cristine D'Clario",
            "lead": "Luz - Rubén",
            "note": ""
          }
        ]
      },
      {
        "title": "DIEZMOS Y OFRENDAS",
        "songs": [
          {
            "name": "Celebraremos",
            "source": "Cfa Music",
            "lead": "Luz",
            "note": ""
          }
        ]
      },
      {
        "title": "FINAL",
        "songs": [
          {
            "name": "A conversar",
            "source": "",
            "lead": "",
            "note": ""
          }
        ]
      }
    ]
  },
  "2026-11-14": {
    "roles": [
      {
        "name": "Teclado",
        "person": "Track"
      },
      {
        "name": "Guitarra Eléctrica",
        "person": "Track"
      },
      {
        "name": "Guitarra Acústica",
        "person": "Rubén"
      },
      {
        "name": "Batería",
        "person": "Track"
      },
      {
        "name": "Bajo",
        "person": "Isaac"
      },
      {
        "name": "Multimedia",
        "person": "Yoel"
      },
      {
        "name": "Redes",
        "person": "Equipo Creativo"
      },
      {
        "name": "Sonido",
        "person": "Santiago"
      }
    ],
    "voces": [
      "Rubén",
      "Cecia",
      "Luz"
    ],
    "sections": [
      {
        "title": "INICIO",
        "songs": [
          {
            "name": "Alegría",
            "source": "Cfa Music",
            "lead": "Cecia",
            "note": ""
          }
        ]
      },
      {
        "title": "ALABANZAS",
        "songs": [
          {
            "name": "Bendeciré",
            "source": "Danilo Montero",
            "lead": "Rubén",
            "note": ""
          },
          {
            "name": "Corre",
            "source": "Cfa Music",
            "lead": "Luz",
            "note": ""
          }
        ]
      },
      {
        "title": "ADORACIONES",
        "songs": [
          {
            "name": "Cuán grande es Él",
            "source": "Chris Tomlin",
            "lead": "Cecia - Rubén",
            "note": ""
          },
          {
            "name": "Tu gracia me basta",
            "source": "Marcos Witt",
            "lead": "Luz",
            "note": ""
          }
        ]
      },
      {
        "title": "DIEZMOS Y OFRENDAS",
        "songs": [
          {
            "name": "Ofrenda de alabanza",
            "source": "Cfa Music",
            "lead": "Rubén",
            "note": ""
          }
        ]
      },
      {
        "title": "FINAL",
        "songs": [
          {
            "name": "Bendición",
            "source": "",
            "lead": "Todo el equipo",
            "note": ""
          }
        ]
      }
    ]
  },
  "2026-11-22": {
    "roles": [
      {
        "name": "Teclado",
        "person": "Track"
      },
      {
        "name": "Guitarra Eléctrica",
        "person": "Track"
      },
      {
        "name": "Guitarra Acústica",
        "person": "Rubén"
      },
      {
        "name": "Batería",
        "person": "Track"
      },
      {
        "name": "Bajo",
        "person": "Isaac"
      },
      {
        "name": "Multimedia",
        "person": "Yoel"
      },
      {
        "name": "Redes",
        "person": "Equipo Creativo"
      },
      {
        "name": "Sonido",
        "person": "Santiago"
      }
    ],
    "voces": [
      "Rubén",
      "Cecia",
      "Luz"
    ],
    "sections": [
      {
        "title": "INICIO",
        "songs": [
          {
            "name": "Júbilo",
            "source": "MSM",
            "lead": "Rubén",
            "note": ""
          }
        ]
      },
      {
        "title": "ALABANZAS",
        "songs": [
          {
            "name": "En ti",
            "source": "Cfa Music",
            "lead": "Cecia",
            "note": ""
          },
          {
            "name": "Hoy Danzo",
            "source": "Cfa Music",
            "lead": "Rubén",
            "note": ""
          },
          {
            "name": "No has perdido",
            "source": "Elevation Worship",
            "lead": "Cecia - Rubén",
            "note": ""
          }
        ]
      },
      {
        "title": "ADORACIONES",
        "songs": [
          {
            "name": "Como no voy a creer?",
            "source": "Cristine D'Clario",
            "lead": "Luz - Rubén",
            "note": ""
          }
        ]
      },
      {
        "title": "DIEZMOS Y OFRENDAS",
        "songs": [
          {
            "name": "Celebraremos",
            "source": "Cfa Music",
            "lead": "Luz",
            "note": ""
          }
        ]
      },
      {
        "title": "FINAL",
        "songs": [
          {
            "name": "A conversar",
            "source": "",
            "lead": "",
            "note": ""
          }
        ]
      }
    ]
  },
  "2026-11-28": {
    "roles": [
      {
        "name": "Teclado",
        "person": "Track"
      },
      {
        "name": "Guitarra Eléctrica",
        "person": "Track"
      },
      {
        "name": "Guitarra Acústica",
        "person": "Rubén"
      },
      {
        "name": "Batería",
        "person": "Track"
      },
      {
        "name": "Bajo",
        "person": "Isaac"
      },
      {
        "name": "Multimedia",
        "person": "Yoel"
      },
      {
        "name": "Redes",
        "person": "Equipo Creativo"
      },
      {
        "name": "Sonido",
        "person": "Santiago"
      }
    ],
    "voces": [
      "Cecia",
      "Luz"
    ],
    "sections": [
      {
        "title": "INICIO",
        "songs": [
          {
            "name": "Casa de alabanza",
            "source": "Cfa Music",
            "lead": "Luz",
            "note": ""
          }
        ]
      },
      {
        "title": "ALABANZAS",
        "songs": [
          {
            "name": "Tu amor no se acaba",
            "source": "Miel San Marcos",
            "lead": "Cecia",
            "note": ""
          },
          {
            "name": "Fiel",
            "source": "Cfa Music",
            "lead": "Rubén",
            "note": ""
          }
        ]
      },
      {
        "title": "ADORACIONES",
        "songs": [
          {
            "name": "Aquí está la presencia",
            "source": "Esteban Dutra",
            "lead": "Cecia - Luz",
            "note": ""
          }
        ]
      },
      {
        "title": "DIEZMOS Y OFRENDAS",
        "songs": [
          {
            "name": "Doy gracias",
            "source": "Cfa Music",
            "lead": "Rubén",
            "note": ""
          }
        ]
      },
      {
        "title": "FINAL",
        "songs": [
          {
            "name": "A conversar",
            "source": "",
            "lead": "",
            "note": ""
          }
        ]
      }
    ]
  },
  "2026-12-06": {
    "roles": [
      {
        "name": "Teclado",
        "person": "Track"
      },
      {
        "name": "Guitarra Eléctrica",
        "person": "Track"
      },
      {
        "name": "Guitarra Acústica",
        "person": "Rubén"
      },
      {
        "name": "Batería",
        "person": "Track"
      },
      {
        "name": "Bajo",
        "person": "Isaac"
      },
      {
        "name": "Multimedia",
        "person": "Yoel"
      },
      {
        "name": "Redes",
        "person": "Equipo Creativo"
      },
      {
        "name": "Sonido",
        "person": "Santiago"
      }
    ],
    "voces": [
      "Rubén",
      "Cecia",
      "Luz"
    ],
    "sections": [
      {
        "title": "INICIO",
        "songs": [
          {
            "name": "Gozo del Señor",
            "source": "Cfa Music",
            "lead": "Cecia",
            "note": ""
          }
        ]
      },
      {
        "title": "ALABANZAS",
        "songs": [
          {
            "name": "Cristo basta",
            "source": "Marco Barrientos",
            "lead": "Rubén",
            "note": ""
          },
          {
            "name": "Nada me separa",
            "source": "Elevation Worship",
            "lead": "Luz",
            "note": ""
          }
        ]
      },
      {
        "title": "ADORACIONES",
        "songs": [
          {
            "name": "Santo Espíritu",
            "source": "Casa de alabanza",
            "lead": "Cecia - Rubén",
            "note": ""
          }
        ]
      },
      {
        "title": "DIEZMOS Y OFRENDAS",
        "songs": [
          {
            "name": "Mi ofrenda",
            "source": "Cfa Music",
            "lead": "Luz",
            "note": ""
          }
        ]
      },
      {
        "title": "FINAL",
        "songs": [
          {
            "name": "A conversar",
            "source": "",
            "lead": "",
            "note": ""
          }
        ]
      }
    ]
  },
  "2026-12-13": {
    "roles": [
      { "name": "Teclado", "person": "Track" },
      { "name": "Guitarra Eléctrica", "person": "Track" },
      { "name": "Guitarra Acústica", "person": "Rubén" },
      { "name": "Batería", "person": "Track" },
      { "name": "Bajo", "person": "Isaac" },
      { "name": "Multimedia", "person": "Yoel" },
      { "name": "Redes", "person": "Equipo Creativo" },
      { "name": "Sonido", "person": "Santiago" }
    ],
    "voces": ["Cecia", "Rubén", "Giuli"],
    "sections": [
      { "title": "INICIO", "songs": [{ "name": "Aleluya", "source": "Cfa Music", "lead": "Cecia", "note": "" }] },
      { "title": "ALABANZAS", "songs": [
        { "name": "Hosanna", "source": "Hillsong", "lead": "Rubén", "note": "" },
        { "name": "Rey de gloria", "source": "Passion", "lead": "Giuli", "note": "" },
        { "name": "Digno es el Señor", "source": "Hillsong", "lead": "Rubén", "note": "" }
      ]},
      { "title": "ADORACIONES", "songs": [
        { "name": "Espíritu Santo ven", "source": "Toma tu lugar", "lead": "Cecia - Rubén", "note": "" }
      ]},
      { "title": "DIEZMOS Y OFRENDAS", "songs": [{ "name": "Tu fidelidad", "source": "Marcos Witt", "lead": "Rubén", "note": "" }] },
      { "title": "FINAL", "songs": [{ "name": "A conversar", "source": "", "lead": "Cecia", "note": "" }] }
    ]
  },
  "2026-12-20": {
    "roles": [
      { "name": "Teclado", "person": "Track" },
      { "name": "Guitarra Eléctrica", "person": "Track" },
      { "name": "Guitarra Acústica", "person": "Rubén" },
      { "name": "Batería", "person": "Track" },
      { "name": "Bajo", "person": "Isaac" },
      { "name": "Multimedia", "person": "Yoel" },
      { "name": "Redes", "person": "Equipo Creativo" },
      { "name": "Sonido", "person": "Santiago" }
    ],
    "voces": ["Heidy", "Cecia", "Rubén", "Gustavo"],
    "sections": [
      { "title": "INICIO", "songs": [{ "name": "Navidad es Jesús", "source": "Cfa Music", "lead": "Heidy", "note": "" }] },
      { "title": "ALABANZAS", "songs": [
        { "name": "Ángeles cantando están", "source": "Tradicional", "lead": "Cecia", "note": "" },
        { "name": "El Salvador nació", "source": "Cfa Music", "lead": "Rubén", "note": "" }
      ]},
      { "title": "ADORACIONES", "songs": [
        { "name": "Noche de paz", "source": "Villancico", "lead": "Gustavo - Heidy", "note": "" }
      ]},
      { "title": "DIEZMOS Y OFRENDAS", "songs": [{ "name": "Doy gracias", "source": "Cfa Music", "lead": "Rubén", "note": "" }] },
      { "title": "FINAL", "songs": [{ "name": "Felicitaciones", "source": "", "lead": "Todo el equipo", "note": "" }] }
    ]
  },
  "2026-12-27": {
    "roles": [
      { "name": "Teclado", "person": "Track" },
      { "name": "Guitarra Eléctrica", "person": "Track" },
      { "name": "Guitarra Acústica", "person": "Rubén" },
      { "name": "Batería", "person": "Track" },
      { "name": "Bajo", "person": "Isaac" },
      { "name": "Multimedia", "person": "Yoel" },
      { "name": "Redes", "person": "Equipo Creativo" },
      { "name": "Sonido", "person": "Santiago" }
    ],
    "voces": ["Rubén", "Cecia", "Luz"],
    "sections": [
      { "title": "INICIO", "songs": [{ "name": "Cuan grande es Él", "source": "Tradicional", "lead": "Rubén", "note": "" }] },
      { "title": "ALABANZAS", "songs": [
        { "name": "Temprano yo te buscaré", "source": "Marcos Witt", "lead": "Cecia", "note": "" },
        { "name": "Poderoso Dios", "source": "Miel San Marcos", "lead": "Luz", "note": "" }
      ]},
      { "title": "ADORACIONES", "songs": [
        { "name": "Tú eres mi refugio", "source": "Cfa Music", "lead": "Rubén - Luz", "note": "" }
      ]},
      { "title": "DIEZMOS Y OFRENDAS", "songs": [{ "name": "Ofrenda de amor", "source": "Cfa Music", "lead": "Cecia", "note": "" }] },
      { "title": "FINAL", "songs": [{ "name": "A conversar", "source": "", "lead": "", "note": "" }] }
    ]
  }
};
