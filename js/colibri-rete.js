// 🌐 Colibrì Coffee Road in rete con la chat (Kamy, 19 dic 2026).
// Ogni cerchia (chat) ha la sua città: clienti condivisi, sempre 2-3 liberi che chiunque può prendere,
// e se tieni male le macchine un altro della chat ti può soffiare il cliente.
// Tabelle: idee/colibri-multi.sql (DA CREARE nella chat di Chiacchiere). Niente cancellazioni: solo insert/update.
// Uso in app.js:  startColibriGiro({ ..., rete: reteColibri(sb, S.circleId, S.me) })

export function reteColibri(sb, circleId, me) {
  const ora = () => new Date().toISOString();
  const pulito = (d) => { const { id, owner, ownerNome, stelle, x, y, ...resto } = d; return x != null ? { ...resto, x, y } : resto; };
  return {
    io: me.id, ioNome: me.username, citta: circleId,
    async avvisa(chi, testo) { await sb.from('colibri_eventi').insert({ circle_id: circleId, user_id: chi, testo }); },
    async carica() {
      const [cl, az] = await Promise.all([
        sb.from('colibri_clienti').select('id,def,owner,owner_nome,stelle').eq('circle_id', circleId),
        sb.from('colibri_aziende').select('user_id,nome,media').eq('circle_id', circleId),
      ]);
      if (cl.error) throw cl.error; if (az.error) throw az.error;
      return {
        clienti: cl.data.map((r) => ({ ...r.def, id: r.id, owner: r.owner, ownerNome: r.owner_nome, stelle: r.stelle })),
        aziende: [...az.data.map((a) => ({ id: a.user_id, nome: a.nome, media: a.media })),
          ...cl.data.filter((r) => r.owner && !az.data.some((a) => a.user_id === r.owner)).map((r) => ({ id: r.owner, nome: r.owner_nome || 'Azienda' }))],
      };
    },
    async nuovi(defs) {
      if (!defs.length) return;
      const { error } = await sb.from('colibri_clienti').insert(defs.map((d) => ({ id: d.id, circle_id: circleId, def: pulito(d), owner: d.owner || null, owner_nome: d.ownerNome || null, stelle: d.stelle ?? 4 })));
      if (error) throw error;
    },
    async prendi(id, nome) { // solo se è ancora libero (se due lo prendono insieme vince il primo)
      const { data, error } = await sb.from('colibri_clienti').update({ owner: me.id, owner_nome: nome, stelle: 4, aggiornato: ora() }).eq('id', id).is('owner', null).select('id');
      if (error) throw error; return !!data?.length;
    },
    async ruba(id, daChi, nome, testo) { // solo se è ancora di quella persona
      const { data, error } = await sb.from('colibri_clienti').update({ owner: me.id, owner_nome: nome, stelle: 4, aggiornato: ora() }).eq('id', id).eq('owner', daChi).select('id');
      if (error) throw error;
      if (data?.length) await sb.from('colibri_eventi').insert({ circle_id: circleId, user_id: daChi, testo });
      return !!data?.length;
    },
    async pubblica({ nome, media, stelle }) {
      await sb.from('colibri_aziende').upsert({ circle_id: circleId, user_id: me.id, nome, media, clienti: Object.keys(stelle).length, aggiornato: ora() });
      await Promise.all(Object.entries(stelle).map(([id, st]) => sb.from('colibri_clienti').update({ stelle: st, owner_nome: nome, aggiornato: ora() }).eq('id', id).eq('owner', me.id)));
    },
    async eventi() {
      const { data } = await sb.from('colibri_eventi').select('id,testo').eq('circle_id', circleId).eq('user_id', me.id).eq('letto', false).order('created_at');
      if (data?.length) await sb.from('colibri_eventi').update({ letto: true }).in('id', data.map((e) => e.id));
      return data || [];
    },
  };
}
