import mongoose from 'mongoose'

// Cached contact details for Dentally patients, so the admin Patients page
// doesn't spend Dentally's 100-requests-per-hour allowance on repeat lookups.
const dentallyPatientSchema = new mongoose.Schema({
  dentallyId:    { type: Number, required: true, unique: true },
  firstName:     String,
  preferredName: String,
  lastName:      String,
  email:         String,
  phone:         String,
  marketing:     Boolean,
  useEmail:      Boolean,
  active:        Boolean,
  fetchedAt:     { type: Date, default: Date.now },
})

export default mongoose.model('DentallyPatient', dentallyPatientSchema)
