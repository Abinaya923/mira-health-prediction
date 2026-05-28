"""Flask application factory."""
import os
from pathlib import Path
from flask import Flask, jsonify
from flask_cors import CORS

from .config import Config
from .extensions import db, migrate


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Ensure instance/ exists for the SQLite fallback
    instance_dir = Path(app.config["SQLALCHEMY_DATABASE_URI"].replace("sqlite:///", "")).parent
    if app.config["SQLALCHEMY_DATABASE_URI"].startswith("sqlite"):
        instance_dir.mkdir(parents=True, exist_ok=True)

    # Extensions
    db.init_app(app)
    migrate.init_app(app, db)
    CORS(app, resources={r"/api/*": {"origins": [app.config["FRONTEND_ORIGIN"]]}})

    # Register routes
    from .routes.patients import patients_bp
    from .routes.health import health_bp
    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(patients_bp, url_prefix="/api")

    # Create tables on first run (simple alternative to running migrations)
    with app.app_context():
        from .models.patient import Patient  # noqa: F401
        db.create_all()

    @app.errorhandler(404)
    def not_found(_):
        return jsonify({"error": "Not found"}), 404

    @app.errorhandler(500)
    def server_error(e):
        app.logger.exception(e)
        return jsonify({"error": "Internal server error"}), 500

    return app
