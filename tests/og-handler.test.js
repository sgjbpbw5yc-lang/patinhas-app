import { describe, test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { encodePetId } from "../src/lib/shortLink.js";

let n = 0;
const realFetch = globalThis.fetch;
const ID = "0b8f6a2e-3c1d-4e5f-9a7b-1c2d3e4f5a6b";

async function load() {
  // og.js lê o ambiente ao carregar: query única força um módulo novo a cada teste
  process.env.VITE_SUPABASE_URL = "https://db.example";
  process.env.VITE_SUPABASE_ANON_KEY = "anon";
  return (await import(`../api/og.js?t=${++n}`)).default;
}

async function call(handler, query, headers = { host: "patinha-bay.vercel.app" }) {
  const res = { headers: {}, code: 0, body: "" };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.status = c => { res.code = c; return res; };
  res.send = b => { res.body = b; return res; };
  await handler({ query, headers }, res);
  return res;
}

afterEach(() => { globalThis.fetch = realFetch; });

// fetch falso que guarda as chamadas
function mockFetch(impl) {
  const f = (...a) => { f.calls.push(a); return impl(...a); };
  f.calls = [];
  globalThis.fetch = f;
  return f;
}
const okJson = data => async () => ({ ok: true, json: async () => data });

describe("api/og.js", () => {
  test("monta og:* de um animal disponível com a chave anon", async () => {
    const f = mockFetch(okJson([{
      id: ID, name: "Rex", status: "available", refreshed_at: new Date().toISOString(),
      photos: ["https://img/rex.jpg"], shelters: { shelter_name: "Abrigo", uf: "DF", cidade: "Brasília", regiao_administrativa: "Gama" },
    }]));
    const res = await call(await load(), { type: "pet", id: ID });
    assert.equal(f.calls[0][1].headers.apikey, "anon");
    assert.doesNotMatch(f.calls[0][0], /contact|whatsapp|address|phone/i);
    assert.equal(res.code, 200);
    assert.equal(res.headers["vary"], "User-Agent");
    assert.ok(res.body.includes(`<meta property="og:title" content="Rex procura um lar · Patinhas">`));
    assert.ok(res.body.includes(`<meta property="og:image" content="https://img/rex.jpg">`));
  });

  test("link curto /p/<código>: decodifica, consulta o animal e usa o link curto como canônico", async () => {
    const f = mockFetch(okJson([{ id: ID, name: "Rex", status: "available", refreshed_at: new Date().toISOString(), photos: [] }]));
    const code = encodePetId(ID);
    const res = await call(await load(), { type: "pet", code });
    assert.ok(f.calls[0][0].includes(`animals?id=eq.${ID}`));
    assert.ok(res.body.includes(`<link rel="canonical" href="https://patinha-bay.vercel.app/p/${code}">`));
  });

  test("código curto inválido não consulta o banco", async () => {
    const f = mockFetch(okJson([]));
    for (const code of ["xyz", "<script>", `${encodePetId(ID).slice(0, 21)}B`, ["a", "b"]]) {
      const res = await call(await load(), { type: "pet", code });
      assert.equal(res.code, 200);
      assert.ok(!res.body.includes("<script>"));
    }
    assert.equal(f.calls.length, 0);
  });

  test("foto do Storage do Supabase vai pelo otimizador da Vercel (mesmo domínio, 640px)", async () => {
    const photo = "https://db.example/storage/v1/object/public/animal-photos/x/1.jpeg";
    mockFetch(okJson([{ id: ID, name: "Rex", status: "available", refreshed_at: new Date().toISOString(), photos: [photo] }]));
    const res = await call(await load(), { type: "pet", id: ID });
    assert.ok(res.body.includes(`og:image" content="https://patinha-bay.vercel.app/_vercel/image?url=${encodeURIComponent(photo).replace(/&/g, "&amp;")}&amp;w=640&amp;q=75"`));
  });

  test("anúncio pausado (14 dias) vira preview genérico, sem expor o animal", async () => {
    const old = new Date(Date.now() - 20 * 864e5).toISOString();
    mockFetch(okJson([{ id: ID, name: "Rex", status: "available", refreshed_at: old, photos: [] }]));
    const res = await call(await load(), { type: "pet", id: ID });
    assert.ok(!res.body.includes("Rex"));
    assert.ok(res.body.includes("og-default.png"));
  });

  test("escapa HTML vindo do banco", async () => {
    mockFetch(okJson([{ shelter_name: `A "B" <c>`, bio: "oi" }]));
    const res = await call(await load(), { type: "abrigo", slug: "abrigo-a" });
    assert.ok(res.body.includes("A &quot;B&quot; &lt;c&gt;"));
    assert.ok(!res.body.includes("<c>"));
  });

  test("id inválido não consulta o banco", async () => {
    const f = mockFetch(okJson([]));
    const res = await call(await load(), { type: "pet", id: "nao-e-uuid" });
    assert.equal(f.calls.length, 0);
    assert.equal(res.code, 200);
  });

  test("og:image só aceita https (javascript:, data: e http viram a imagem padrão)", async () => {
    for (const bad of ["javascript:alert(1)", "data:image/png;base64,AAAA", "http://img/rex.jpg", "https://u:p@img/rex.jpg", "//img/rex.jpg"]) {
      mockFetch(okJson([{ id: ID, name: "Rex", status: "available", refreshed_at: new Date().toISOString(), photos: [bad] }]));
      const res = await call(await load(), { type: "pet", id: ID });
      assert.ok(res.body.includes(`<meta property="og:image" content="https://patinha-bay.vercel.app/og-default.png">`), bad);
      assert.ok(!res.body.includes(bad), bad);
    }
  });

  test("logo do abrigo com esquema perigoso não entra no og:image", async () => {
    mockFetch(okJson([{ shelter_name: "Abrigo", logo_url: "javascript:alert(1)" }]));
    const res = await call(await load(), { type: "abrigo", slug: "abrigo-a" });
    assert.ok(!res.body.includes("javascript:"));
  });

  test("Host forjado não vira og:url/canonical de outro site", async () => {
    mockFetch(okJson([]));
    for (const host of ["evil.example", "patinha-bay.vercel.app.evil.example", "a\"><script>", "evil.example:443"]) {
      const res = await call(await load(), { type: "pet", id: ID }, { "x-forwarded-host": host });
      assert.ok(!res.body.includes("evil"), host);
      assert.ok(!res.body.includes("<script>"), host);
      assert.ok(res.body.includes(`<link rel="canonical" href="https://patinha-bay.vercel.app">`), host);
    }
    const preview = await call(await load(), { type: "pet", id: ID }, { host: "patinha-git-x-team.vercel.app" });
    assert.ok(preview.body.includes("https://patinha-git-x-team.vercel.app/og-default.png"));
  });

  test("slug/id com injeção de query nunca chega ao Supabase", async () => {
    const f = mockFetch(okJson([]));
    for (const q of [
      { type: "abrigo", slug: "a&select=*" }, { type: "abrigo", slug: "../shelter_contacts" },
      { type: "abrigo", slug: ["a", "b"] }, { type: "pet", id: `${ID}&select=*` }, { type: "pet", id: "or=(id.not.is.null)" },
    ]) await call(await load(), q);
    assert.equal(f.calls.length, 0);
  });

  test("falha do banco nunca vira erro para o robô", async () => {
    mockFetch(async () => { throw new Error("offline"); });
    const res = await call(await load(), { type: "abrigo", slug: "abrigo-amigo" });
    assert.equal(res.code, 200);
  });
});

describe("vercel.json", () => {
  const cfg = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  test("só robôs vão para api/og e o fallback do SPA não captura /api nem /assets", () => {
    const bot = cfg.rewrites.filter(r => r.has);
    assert.deepEqual(bot.map(r => r.source), ["/pet/:id", "/p/:code", "/abrigo/:slug"]);
    const fallback = new RegExp(`^${cfg.rewrites.at(-1).source}$`);
    assert.equal(fallback.test("/assets/index.js"), false);
    assert.equal(fallback.test("/api/og"), false);
    assert.equal(fallback.test("/_vercel/image"), false);
    assert.equal(fallback.test("/p/abc"), true);
    assert.equal(fallback.test("/pet/abc"), true);
  });
  test("cabeçalhos de segurança em todas as rotas (anti-clickjacking, nosniff)", () => {
    const all = cfg.headers.find(h => h.source === "/(.*)");
    const get = k => all.headers.find(h => h.key === k)?.value;
    assert.equal(get("X-Frame-Options"), "DENY");
    assert.match(get("Content-Security-Policy"), /frame-ancestors 'none'/);
    assert.equal(get("X-Content-Type-Options"), "nosniff");
  });
});
