"""Marshmallow schemas — validate incoming JSON before it reaches the DB."""
from datetime import date
from marshmallow import Schema, fields, validate, validates, ValidationError


class PatientSchema(Schema):
    """Schema for creating a new patient. All fields required."""

    full_name = fields.Str(
        required=True,
        validate=validate.Length(min=2, max=100, error="Full name must be 2-100 characters."),
    )
    dob = fields.Date(
        required=True,
        error_messages={"invalid": "Date of birth must be in YYYY-MM-DD format."},
    )
    email = fields.Email(
        required=True,
        error_messages={"invalid": "Please provide a valid email address."},
    )
    glucose = fields.Float(
        required=True,
        validate=validate.Range(min=0.01, max=1000, error="Glucose must be a positive number."),
    )
    haemoglobin = fields.Float(
        required=True,
        validate=validate.Range(min=0.01, max=30, error="Haemoglobin must be a positive number (typical range 5-20)."),
    )
    cholesterol = fields.Float(
        required=True,
        validate=validate.Range(min=0.01, max=1000, error="Cholesterol must be a positive number."),
    )

    @validates("dob")
    def validate_dob(self, value, **kwargs):
        if value > date.today():
            raise ValidationError("Date of birth cannot be in the future.")
        if value.year < 1900:
            raise ValidationError("Date of birth seems too far in the past.")


class PatientUpdateSchema(PatientSchema):
    """Same rules as create. All fields still required on update for simplicity."""
    pass
