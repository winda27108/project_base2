
const { buildSchema } = require("graphql");

const {
  getEvents,
  getOrganisasi,
  getEventById,
  getOrganisasiById,
  createEvent
} = require("../services/eventService");

// Definisi tipe data GraphQL
const schema = buildSchema(`
  type Event {
    id: ID!
    nama_event: String!
    lokasi_kota: String!
    tanggal: String!
    organisasi_id: ID
    cuaca: Weather
    rekomendasi: String
    organisasi: Organisasi
  }

  type Weather {
    temp: Float
    condition: String
    humidity: Int
  }

  type Organisasi {
    id: ID!
    nama_organisasi: String!
    fakultas: String!
    universitas: String
    events: [Event!]!
  }

  type Query {
    events: [Event!]!
    event(id: ID!): Event
    organisasi: [Organisasi!]!
    organisasiById(id: ID!): Organisasi
  }

  type Mutation {
    addEvent(
      nama_event: String!
      lokasi_kota: String!
      tanggal: String!
      organisasi_id: ID
    ): Event!
  }
`);

// Menghubungkan kegiatan dengan organisasi
function attachEventOrganization(event) {
  if (!event) return null;

  return {
    ...event,
    organisasi: () => getOrganisasiById(event.organisasi_id)
  };
}

// Menghubungkan organisasi dengan kegiatan
function attachOrganizationEvents(org) {
  if (!org) return null;

  return {
    ...org,
    events: () =>
      getEvents()
        .filter(event =>
          String(event.organisasi_id) === String(org.id)
        )
        .map(attachEventOrganization)
  };
}

// Resolver GraphQL
const root = {
  events: () => getEvents().map(attachEventOrganization),

  event: ({ id }) =>
    attachEventOrganization(getEventById(id)),

  organisasi: () =>
    getOrganisasi().map(attachOrganizationEvents),

  organisasiById: ({ id }) =>
    attachOrganizationEvents(getOrganisasiById(id)),

  addEvent: (args) =>
    attachEventOrganization(createEvent(args))
};

module.exports = {
  schema,
  root
};
