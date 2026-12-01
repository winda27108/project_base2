// Menerima services dari luar, jadi tidak menulis ulang logika REST.
module.exports = function buildRoot({ eventService, organisasiService }) {
  const toEvent = (e) =>
    e && {
      ...e,
      organisasi: async () => {
        const o = await organisasiService.getById(e.organisasi_id);
        return toOrganisasi(o);
      },
    };

  const toOrganisasi = (o) =>
    o && {
      ...o,
      events: async () => {
        const semua = await eventService.list();
        return semua.filter((e) => e.organisasi_id === o.id).map(toEvent);
      },
    };

  return {
    events: async () => (await eventService.list()).map(toEvent),
    event: async ({ id }) => toEvent(await eventService.getById(id)),
    organisasiList: async () => (await organisasiService.list()).map(toOrganisasi),
    createEvent: async (args) => toEvent(await eventService.create(args)),
  };
};
