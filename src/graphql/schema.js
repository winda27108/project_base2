const { buildSchema } = require('graphql');

module.exports = buildSchema(`
  type Organisasi {
    id: ID!
    nama: String!
    fakultas: String
    events: [Event]
  }

  type Event {
    id: ID!
    nama_event: String!
    tanggal: String
    lokasi_kota: String
    organisasi: Organisasi
  }

  type Query {
    events: [Event]
    event(id: ID!): Event
    organisasiList: [Organisasi]
  }

  type Mutation {
    createEvent(
      nama_event: String!
      tanggal: String!
      lokasi_kota: String!
      organisasi_id: ID!
    ): Event
  }
`);