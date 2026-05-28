"""CRUD endpoints for Patient records."""
from flask import Blueprint, jsonify, request
from marshmallow import ValidationError
from sqlalchemy.exc import IntegrityError

from ..extensions import db
from ..models.patient import Patient
from ..schemas.patient_schema import PatientSchema, PatientUpdateSchema
from ..services.prediction_service import predict_remarks

patients_bp = Blueprint("patients", __name__)

patient_schema = PatientSchema()
patient_update_schema = PatientUpdateSchema()


def _serialize(p: Patient) -> dict:
    return p.to_dict()


@patients_bp.get("/patients")
def list_patients():
    patients = Patient.query.order_by(Patient.created_at.desc()).all()
    return jsonify([_serialize(p) for p in patients])


@patients_bp.get("/patients/<int:patient_id>")
def get_patient(patient_id: int):
    patient = Patient.query.get(patient_id)
    if not patient:
        return jsonify({"error": "Patient not found."}), 404
    return jsonify(_serialize(patient))


@patients_bp.post("/patients")
def create_patient():
    json_data = request.get_json(silent=True) or {}
    try:
        data = patient_schema.load(json_data)
    except ValidationError as err:
        return jsonify({"errors": err.messages}), 400

    # Run prediction before persisting so remarks are stored on the row
    remarks = predict_remarks(
        glucose=data["glucose"],
        haemoglobin=data["haemoglobin"],
        cholesterol=data["cholesterol"],
    )

    patient = Patient(
        full_name=data["full_name"].strip(),
        dob=data["dob"],
        email=data["email"].lower().strip(),
        glucose=data["glucose"],
        haemoglobin=data["haemoglobin"],
        cholesterol=data["cholesterol"],
        remarks=remarks,
    )
    db.session.add(patient)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"errors": {"email": ["A patient with this email already exists."]}}), 409

    return jsonify(_serialize(patient)), 201


@patients_bp.put("/patients/<int:patient_id>")
def update_patient(patient_id: int):
    patient = Patient.query.get(patient_id)
    if not patient:
        return jsonify({"error": "Patient not found."}), 404

    json_data = request.get_json(silent=True) or {}
    try:
        data = patient_update_schema.load(json_data)
    except ValidationError as err:
        return jsonify({"errors": err.messages}), 400

    patient.full_name = data["full_name"].strip()
    patient.dob = data["dob"]
    patient.email = data["email"].lower().strip()
    patient.glucose = data["glucose"]
    patient.haemoglobin = data["haemoglobin"]
    patient.cholesterol = data["cholesterol"]
    # Re-run prediction because blood values may have changed
    patient.remarks = predict_remarks(
        glucose=data["glucose"],
        haemoglobin=data["haemoglobin"],
        cholesterol=data["cholesterol"],
    )

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"errors": {"email": ["A patient with this email already exists."]}}), 409

    return jsonify(_serialize(patient))


@patients_bp.delete("/patients/<int:patient_id>")
def delete_patient(patient_id: int):
    patient = Patient.query.get(patient_id)
    if not patient:
        return jsonify({"error": "Patient not found."}), 404
    db.session.delete(patient)
    db.session.commit()
    return jsonify({"message": "Deleted", "id": patient_id})
