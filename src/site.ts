export const title = "Félix Laplante";

export const pages = [
  { path: "", en: "Home", fr: "Accueil" },
  { path: "publications", en: "Publications", fr: "Publications" },
  { path: "software", en: "Software", fr: "Logiciels" },
  { path: "talks", en: "Talks", fr: "Communications" },
  { path: "photos", en: "Photos", fr: "Photos" },
  { asset: "/assets/cv.pdf", en: "CV", fr: "CV" },
  { path: "contact", en: "Contact", fr: "Contact" },
];

export const socials = [
  { href: "mailto:contact@felixlaplante.com", label: "Email", labelFr: "Courriel", icon: "mail-line" },
  { href: "https://arxiv.org/search/stat?searchtype=author&query=Laplante,+F", label: "arXiv", icon: "file-text-line" },
  { href: "https://scholar.google.com/citations?user=uRGOOqIAAAAJ", label: "Google Scholar", icon: "graduation-cap-line" },
  { href: "https://github.com/felixlaplante0", label: "GitHub", icon: "github-line" },
  { href: "https://www.linkedin.com/in/felix-laplante/", label: "LinkedIn", icon: "linkedin-line" },
];

export const flickr = "https://www.flickr.com/photos/195532596@N02/";

/** Photo sections, in page order. */
export const themes = [
  { id: "macro", en: "Macro", fr: "Macro" },
  { id: "nature", en: "Nature", fr: "Nature" },
  { id: "mountains", en: "Mountains", fr: "Montagne" },
  { id: "travel", en: "Travel", fr: "Voyages" },
  { id: "urbex", en: "Urbex", fr: "Urbex" },
  { id: "monochrome", en: "Black and white", fr: "Noir et blanc" },
];
