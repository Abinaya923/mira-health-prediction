"""Patient ORM model — one row per patient record."""
from datetime import datetime, date
from sqlalchemy import Column, Integer, String, Date, Float, DateTime, Text

from ..extensions import db


class Patient(db.Model):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True)
    full_name = Column(String(100), nullable=False)
    dob = Column(Date, nullable=False)
    email = Column(String(255), nullable=False, unique=True, index=True)
    glucose = Column(Float, nullable=False)
    haemoglobin = Column(Float, nullable=False)
    cholesterol = Column(Float, nullable=False)
    remarks = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "full_name": self.full_name,
            "dob": self.dob.isoformat() if isinstance(self.dob, date) else self.dob,
            "email": self.email,
            "glucose": self.glucose,
            "haemoglobin": self.haemoglobin,
            "cholesterol": self.cholesterol,
            "remarks": self.remarks,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
