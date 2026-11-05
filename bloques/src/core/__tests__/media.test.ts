import { describe, expect, it } from "vitest";
import { directImageUrl, looksLikeImageUrl } from "../../ui/editor/media";

describe("enlaces de imagen", () => {
  it("reconoce enlaces directos a imágenes", () => {
    expect(looksLikeImageUrl("https://ejemplo.com/foto.JPG")).toBe(true);
    expect(looksLikeImageUrl("https://ejemplo.com/a/b.webp?w=800#x")).toBe(true);
    expect(looksLikeImageUrl("data:image/png;base64,AAAA")).toBe(true);
    expect(looksLikeImageUrl("https://ejemplo.com/articulo")).toBe(false);
    expect(looksLikeImageUrl("mira https://ejemplo.com/foto.png")).toBe(false);
  });

  it("convierte enlaces de páginas en el enlace directo a la imagen", () => {
    expect(directImageUrl("  ejemplo.com/foto.png ")).toBe("https://ejemplo.com/foto.png");
    expect(directImageUrl("https://www.google.com/imgres?imgurl=https%3A%2F%2Fcdn.ejemplo.com%2Fgato.jpg&imgrefurl=x")).toBe("https://cdn.ejemplo.com/gato.jpg");
    expect(directImageUrl("https://imgur.com/AbC123x")).toBe("https://i.imgur.com/AbC123x.png");
    expect(directImageUrl("https://imgur.com/a/AbC123x")).toBe("https://imgur.com/a/AbC123x");
    expect(directImageUrl("https://drive.google.com/file/d/1aB-c_D/view?usp=sharing")).toBe("https://drive.google.com/thumbnail?id=1aB-c_D&sz=w2000");
    expect(directImageUrl("https://www.dropbox.com/s/abc/foto.png?dl=0")).toBe("https://www.dropbox.com/s/abc/foto.png?raw=1");
    expect(directImageUrl("https://github.com/usuario/repo/blob/main/docs/img.png")).toBe("https://raw.githubusercontent.com/usuario/repo/main/docs/img.png");
    expect(directImageUrl("https://commons.wikimedia.org/wiki/File:Gato.jpg")).toBe("https://commons.wikimedia.org/wiki/Special:FilePath/Gato.jpg");
    expect(directImageUrl("https://es.wikipedia.org/wiki/Gato#/media/Archivo:Gato.jpg")).toBe("https://commons.wikimedia.org/wiki/Special:FilePath/Gato.jpg");
    expect(directImageUrl("data:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA");
  });
});
