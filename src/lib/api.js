import { supabase } from "./supabase.js";
import { locationColumns } from "./locations.js";
import { PROFILE_COLS, imageFileError, safeExt } from "./security.js";
import { compressImage } from "./image.js";
import { partnersApi } from "./apiPartners.js";
import { happyApi } from "./apiHappy.js";
import { onboardingApi } from "./apiOnboarding.js";
import { matchesApi } from "./apiMatches.js";

const sleep = ms => new Promise(r => setTimeout(r, ms));

export const api = {
  ...partnersApi, // 3F: saveDeliveryAddress, addPartnerNeed, removePartnerNeed
  ...happyApi,    // Pacote 4: uploadHappyPhoto, submitHappyEnding, saveHappyEnding
  ...matchesApi,  // Pacote 6A: withdrawMatch, confirmVisitInterest (RPCs do adotante)
  ...onboardingApi, // Onboarding do protetor: saveOnboardingPlace/Band, saveShelterType, completeShelterProfile

  // ── Auth ──────────────────────────────────────────────────────────────────

  async signUp({ email, password, name, role }) {
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: { name, role } },
    });
    if (error) return { data, error };

    // O trigger handle_new_user leva ~1s para criar o profile.
    // Protetores também precisam de um registro em shelters (exigido pelo RLS
    // da tabela animals: auth.uid() = shelter_id).
    if (role === "protetor" && data?.user?.id) {
      await sleep(1200);
      await supabase.from("shelters").insert({
        id: data.user.id,
        shelter_name: name,
      });
    }
    return { data, error };
  },

  async signIn({ email, password }) {
    return supabase.auth.signInWithPassword({ email, password });
  },

  // Recuperação de senha: o e-mail leva de volta ao app (URL precisa estar na lista do Supabase Auth)
  async sendPasswordReset(email) {
    return supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
  },

  async updatePassword(password) {
    return supabase.auth.updateUser({ password });
  },

  // Chama cb() quando o link de recuperação abre o app (evento PASSWORD_RECOVERY); devolve a função que cancela
  onPasswordRecovery(cb) {
    const { data } = supabase.auth.onAuthStateChange(event => { if (event === "PASSWORD_RECOVERY") cb(); });
    return () => data.subscription.unsubscribe();
  },

  async signOut() {
    return supabase.auth.signOut();
  },

  // Retry até 5x — o trigger do Supabase pode levar até ~3.5s para criar o perfil
  async getProfile(userId, retries = 5) {
    for (let i = 0; i < retries; i++) {
      const { data } = await supabase
        .from("profiles").select(PROFILE_COLS).eq("id", userId).single(); // sem e-mail (grant por coluna)
      if (data) return data;
      await sleep(700);
    }
    return null;
  },

  // Garante que o protetor tenha registro em shelters (para contas antigas
  // criadas antes dessa correção).
  async ensureShelter(userId, name) {
    const { data } = await supabase
      .from("shelters").select("id").eq("id", userId).maybeSingle();
    if (data) return;
    await supabase.from("shelters").insert({
      id: userId,
      shelter_name: name || "Meu Abrigo",
    });
  },

  // ── Animais ───────────────────────────────────────────────────────────────

  async saveAnimal(animal, shelterId) {
    const payload = { ...animal, shelter_id: shelterId };
    delete payload.shelters; // campo de join, não existe na tabela
    delete payload.refreshed_at; // só o botão "Ainda disponível" mexe nisso (refreshAnimal)

    if (animal.id) {
      const { error } = await supabase
        .from("animals").update(payload).eq("id", animal.id);
      return { data: null, error };
    }

    // INSERT — deixa o Postgres gerar o UUID
    delete payload.id;
    const { data, error } = await supabase
      .from("animals").insert(payload).select().single();
    return { data, error };
  },

  // Excluir (RLS animals_delete_own; cascata em matches/messages/swipes). .select() detecta 0 linhas.
  // Fotos primeiro (a policy do Storage exige a linha do animal); falha nas fotos não impede a exclusão.
  async deleteAnimal(animalId) {
    try {
      const bucket = supabase.storage.from("animal-photos");
      const { data: files } = await bucket.list(animalId, { limit: 100 });
      if (files?.length) await bucket.remove(files.map(f => `${animalId}/${f.name}`));
    } catch { /* best-effort */ }
    const { data, error } = await supabase.from("animals").delete().eq("id", animalId).select("id");
    if (!error && (data || []).length === 0) {
      return { error: { message: "Animal não excluído (sem permissão?)." } };
    }
    return { error };
  },

  // "Ainda disponível": confirma o anúncio e devolve o animal à vitrine pública (14 dias).
  // O .select() detecta quando o RLS não atualizou nenhuma linha.
  async refreshAnimal(animalId) {
    const { data, error } = await supabase
      .from("animals").update({ refreshed_at: new Date().toISOString() })
      .eq("id", animalId).select("id");
    if (!error && (data || []).length === 0) {
      return { error: { message: "Animal não atualizado (sem permissão?)." } };
    }
    return { error };
  },

  // RLS do Storage: só na pasta de um animal do próprio abrigo; só imagem até 10 MB (bucket).
  async uploadAnimalPhoto(file, animalId) {
    const bad = imageFileError(file);
    if (bad) return { url: null, error: { message: bad, local: true } };
    const small = await compressImage(file);
    const path = `${animalId}/${Date.now()}.${safeExt(small.name)}`;
    const { error } = await supabase.storage
      .from("animal-photos").upload(path, small);
    if (error) return { url: null, error };
    const { data } = supabase.storage
      .from("animal-photos").getPublicUrl(path);
    return { url: data.publicUrl, error: null };
  },

  // ── Perfil do abrigo ──────────────────────────────────────────────────────

  // Logo no bucket público shelter-logos, sempre na pasta do próprio abrigo (RLS).
  async uploadShelterLogo(file, shelterId) {
    const bad = imageFileError(file);
    if (bad) return { url: null, error: { message: bad, local: true } };
    const small = await compressImage(file);
    const path = `${shelterId}/${Date.now()}.${safeExt(small.name)}`;
    const { error } = await supabase.storage.from("shelter-logos").upload(path, small);
    if (error) return { url: null, error };
    const { data } = supabase.storage.from("shelter-logos").getPublicUrl(path);
    return { url: data.publicUrl, error: null };
  },

  // shelters é público (nada sensível). O WhatsApp vai para shelter_contacts,
  // que só o próprio abrigo e adotantes com match conseguem ler.
  async saveShelterProfile(userId, v) {
    const { data, error } = await supabase.from("shelters").upsert({
      id: userId,
      shelter_name: v.shelter_name.trim(),
      shelter_type: v.shelter_type,
      ...locationColumns(v),
      bio: v.bio?.trim() || null,
      instagram: v.instagram || null,
      adoption_criteria: v.adoption_criteria,
      logo_url: v.logo_url || null,
      // slug vazio: o banco mantém o atual (trigger shelters_set_slug)
      ...(v.slug ? { slug: v.slug } : {}),
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" }).select().single();
    if (error) return { data: null, whatsapp: null, error };

    if (v.whatsapp) {
      const { error: cErr } = await supabase.from("shelter_contacts")
        .upsert({ id: userId, whatsapp: v.whatsapp, updated_at: new Date().toISOString() }, { onConflict: "id" });
      if (cErr) return { data: null, whatsapp: null, error: cErr };
    } else {
      const { error: dErr } = await supabase.from("shelter_contacts").delete().eq("id", userId);
      if (dErr) return { data: null, whatsapp: null, error: dErr };
    }

    return { data, whatsapp: v.whatsapp || null, error: null };
  },

  // Apoio ao abrigo (3E, Painel > SupportConfigModal): Pix direto + 1 link da Lista de Desejos Amazon.
  // Separado do perfil: o upsert do perfil nunca mexe nestes campos. Públicos de propósito; nunca
  // endereço residencial. O .select() detecta quando nenhuma linha foi atualizada.
  async saveShelterSupport(userId, v) {
    const { data, error } = await supabase.from("shelters").update({
      pix_key: v.pix_key?.trim() || null,
      pix_holder: v.pix_holder?.trim() || null,
      amazon_wishlist_url: v.amazon_wishlist_url || null,
      updated_at: new Date().toISOString(),
    }).eq("id", userId).select().maybeSingle();
    if (!error && !data) return { data: null, error: { message: "Abrigo não encontrado (sem permissão?)." } };
    return { data, error };
  },

  // Lista de Insumos (máx. 5, trigger no banco). SEM USO na UI desde o 3E; a tabela segue no banco
  // e esta função fica reservada ao Pacote 3F (parceiros). Sincroniza: remove o que saiu, atualiza o que
  // já existia (tem id) e insere o novo. Remove primeiro para o limite de 5 nunca estourar.
  async saveWishlist(shelterId, items) {
    const T = "shelter_wishlist_items";
    const cur = await supabase.from(T).select("id").eq("shelter_id", shelterId);
    if (cur.error) return { data: null, error: cur.error };
    const keep = items.filter(i => i.id).map(i => i.id);
    const drop = (cur.data || []).map(r => r.id).filter(id => !keep.includes(id));
    if (drop.length) {
      const { error } = await supabase.from(T).delete().eq("shelter_id", shelterId).in("id", drop);
      if (error) return { data: null, error };
    }
    const row = (i, idx) => ({
      title: i.title.trim(),
      price_hint: i.price_hint?.trim() || null,
      external_url: i.external_url.trim(),
      position: idx,
    });
    for (let idx = 0; idx < items.length; idx++) {
      if (!items[idx].id) continue;
      const { error } = await supabase.from(T).update(row(items[idx], idx))
        .eq("id", items[idx].id).eq("shelter_id", shelterId);
      if (error) return { data: null, error };
    }
    const fresh = items.map((i, idx) => (i.id ? null : { shelter_id: shelterId, ...row(i, idx) })).filter(Boolean);
    if (fresh.length) {
      const { error } = await supabase.from(T).insert(fresh);
      if (error) return { data: null, error };
    }
    return supabase.from(T).select("*").eq("shelter_id", shelterId).order("position");
  },

  // ── Swipes ────────────────────────────────────────────────────────────────

  async swipe(adotanteId, animalId, direction) {
    return supabase.from("swipes").upsert(
      { adotante_id: adotanteId, animal_id: animalId, direction },
      { onConflict: "adotante_id,animal_id" }
    );
  },

  async getSwipes(adotanteId) {
    const { data } = await supabase
      .from("swipes").select("animal_id, direction").eq("adotante_id", adotanteId);
    return data || [];
  },

  // "Rever animais que passei": apaga só os 'pass' (likes e matches ficam).
  // O .select() permite detectar quando o RLS não deixou apagar nada.
  async resetPassedSwipes(adotanteId, animalIds) {
    if (!animalIds.length) return { error: null };
    const { data, error } = await supabase
      .from("swipes").delete()
      .eq("adotante_id", adotanteId)
      .eq("direction", "pass")
      .in("animal_id", animalIds)
      .select("id");
    if (!error && (data || []).length === 0) {
      return { error: { message: "Nenhum swipe removido (verifique a policy swipes_delete_own_pass)." } };
    }
    return { error };
  },

  // ── Perfil do adotante ────────────────────────────────────────────────────

  // WhatsApp e Instagram (opcionais) vão para adotante_contacts, isolados do perfil de triagem:
  // o abrigo só lê depois de aprovar o match (in_contact+). had = { whatsapp, instagram }: já havia
  // valor salvo (só então campo vazio limpa; antes da migration do Instagram a coluna nunca é enviada
  // sem valor). Sem nenhum dos dois a linha é apagada (check has_contact).
  // O contato é gravado ANTES do perfil: se o WhatsApp já pertence a outra conta (índice único, 23505), nada é salvo pela metade.
  async saveAdotanteProfile(userId, v, had = {}) {
    const now = new Date().toISOString();
    const wa = v.whatsapp || null, ig = v.instagram || null;
    if (wa || ig) {
      const row = { user_id: userId, whatsapp: wa, updated_at: now };
      if (ig || had.instagram) row.instagram = ig;
      const { error: cErr } = await supabase.from("adotante_contacts").upsert(row, { onConflict: "user_id" });
      if (cErr) return { data: null, whatsapp: null, instagram: null, error: cErr };
    } else if (had.whatsapp || had.instagram) {
      const { error: dErr } = await supabase.from("adotante_contacts").delete().eq("user_id", userId);
      if (dErr) return { data: null, whatsapp: null, instagram: null, error: dErr };
    }
    const { data, error } = await supabase.from("adotante_profiles").upsert({
      id: userId,
      ...locationColumns(v),
      housing_type: v.housing_type,
      has_yard: v.housing_type === "casa_quintal",
      has_screens: v.has_screens,
      has_children: v.has_children,
      has_other_pets: v.has_other_pets,
      hours_alone: v.hours_alone,
      maintenance_level: v.maintenance_level,
      had_pets_before: !!v.had_pets_before,
      bio: v.bio?.trim() || null,
      completed_at: now,
      updated_at: now,
    }, { onConflict: "id" }).select().single();
    if (error) return { data: null, whatsapp: null, instagram: null, error };
    return { data, whatsapp: wa, instagram: ig, error: null };
  },

  // ── Funil pós-match (protetor) ────────────────────────────────────────────

  // in_contact | visit_scheduled | cancelled. 'adopted' passa por adoptMatch. Só status/visit_at têm
  // grant de UPDATE; o trigger matches_guard_update barra voltar a pending e reabrir interesse retirado.
  // O .select() detecta quando o RLS não atualizou nenhuma linha.
  async updateMatchStatus(matchId, status, visitAt = null) {
    const { data, error } = await supabase
      .from("matches")
      .update({
        status,
        visit_at: status === "visit_scheduled" ? visitAt : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", matchId)
      .select("id");
    if (!error && (data || []).length === 0) {
      return { error: { message: "Match não atualizado (sem permissão?)." } };
    }
    return { error };
  },

  // Abrigo recusa um interesse 'pending': match -> cancelled + mensagem educada no chat, atômico.
  // Devolve a mensagem criada (o app a entrega ao adotante ao vivo) ou null se já estava cancelado.
  async declineMatch(matchId) {
    return supabase.rpc("decline_match", { p_match_id: matchId });
  },

  // Atômico no banco: match -> adopted, animal -> adopted, demais matches abertos
  // do animal -> cancelled (+ mensagem de sistema no chat de cada um).
  async adoptMatch(matchId) {
    return supabase.rpc("adopt_match", { p_match_id: matchId });
  },

  // Protetor: "Voltar para disponível" (animal adopted -> available, refreshed_at = agora).
  // Atômico: o match que estava 'adopted' vira 'cancelled' com aviso no chat.
  async reopenAnimal(animalId) {
    return supabase.rpc("reopen_animal", { p_animal_id: animalId });
  },

  // ── Mensagens ─────────────────────────────────────────────────────────────

  // Só grava no banco. O envio em tempo real é feito pelo canal já inscrito
  // em useChatInbox (ver hooks/index.js) — criar um segundo canal com o mesmo
  // topic no mesmo client causa conflito no supabase-js.
  async sendMessage(matchId, senderId, content) {
    const { data, error } = await supabase
      .from("messages")
      .insert({ match_id: matchId, sender_id: senderId, content })
      .select().single();
    return { data, error };
  },
};
