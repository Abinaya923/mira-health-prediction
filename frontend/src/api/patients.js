import axios from 'axios'

const client = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

export const listPatients = () => client.get('/patients').then(r => r.data)

export const getPatient = (id) => client.get(`/patients/${id}`).then(r => r.data)

export const createPatient = (payload) => client.post('/patients', payload).then(r => r.data)

export const updatePatient = (id, payload) => client.put(`/patients/${id}`, payload).then(r => r.data)

export const deletePatient = (id) => client.delete(`/patients/${id}`).then(r => r.data)
