from sqlalchemy import Column, String, Integer, Float, Boolean, Text
from database import Base

class CategoryModel(Base):
    __tablename__ = "categories"
    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    icon = Column(String, nullable=False)
    color = Column(String, nullable=False)
    sort_order = Column(Integer, default=0)
    is_system = Column(Boolean, default=False)
    created_at = Column(String, nullable=False)
    updated_at = Column(String, nullable=False)

class TaskModel(Base):
    __tablename__ = "tasks"
    id = Column(String, primary_key=True)
    category_id = Column(String, nullable=False)
    subcategory_id = Column(String, nullable=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    target_type = Column(String, default="boolean")
    target_value = Column(Float, default=1.0)
    target_unit = Column(String, nullable=True)
    sort_order = Column(Integer, default=0)
    show_on_today = Column(Boolean, default=True)
    reminder_time = Column(String, nullable=True)
    is_archived = Column(Boolean, default=False)
    created_at = Column(String, nullable=False)
    updated_at = Column(String, nullable=False)

class TaskCompletionModel(Base):
    __tablename__ = "task_completions"
    id = Column(String, primary_key=True)
    task_id = Column(String, nullable=False)
    date = Column(String, nullable=False)
    completed_at = Column(String, nullable=False)
    value = Column(Float, default=1.0)
    notes = Column(Text, nullable=True)
    status = Column(String, default="completed")

class BodyWeightModel(Base):
    __tablename__ = "body_weight_logs"
    id = Column(String, primary_key=True)
    date = Column(String, nullable=False)
    weight = Column(Float, nullable=False)
    unit = Column(String, default="kg")
    notes = Column(Text, nullable=True)
    created_at = Column(String, nullable=False)

class WorkoutLogModel(Base):
    __tablename__ = "workout_logs"
    id = Column(String, primary_key=True)
    template_id = Column(String, nullable=True)
    template_name = Column(String, nullable=True)
    date = Column(String, nullable=False)
    duration_minutes = Column(Integer, default=0)
    completed = Column(Boolean, default=True)
    notes = Column(Text, nullable=True)
    created_at = Column(String, nullable=False)

class StudySessionModel(Base):
    __tablename__ = "study_sessions"
    id = Column(String, primary_key=True)
    subcategory_id = Column(String, nullable=True)
    category_type = Column(String, nullable=False)
    date = Column(String, nullable=False)
    topic = Column(String, nullable=False)
    duration_minutes = Column(Integer, default=0)
    problems_solved = Column(Integer, default=0)
    difficulty = Column(String, nullable=True)
    link = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(String, nullable=False)

class AssignmentModel(Base):
    __tablename__ = "assignments"
    id = Column(String, primary_key=True)
    title = Column(String, nullable=False)
    subject = Column(String, nullable=False)
    due_date = Column(String, nullable=False)
    priority = Column(String, default="medium")
    is_completed = Column(Boolean, default=False)
    completed_at = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(String, nullable=False)

class InternshipApplicationModel(Base):
    __tablename__ = "internship_applications"
    id = Column(String, primary_key=True)
    company = Column(String, nullable=False)
    role = Column(String, nullable=False)
    applied_date = Column(String, nullable=False)
    status = Column(String, default="applied")
    follow_up_date = Column(String, nullable=True)
    link = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(String, nullable=False)

class DailyMetricModel(Base):
    __tablename__ = "daily_metrics"
    id = Column(String, primary_key=True)
    date = Column(String, unique=True, nullable=False)
    mood = Column(Integer, nullable=True)
    energy = Column(Integer, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(String, nullable=False)
    updated_at = Column(String, nullable=False)
