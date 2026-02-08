const express = require('express');
const mongoose = require('mongoose');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Review = require('../models/Review');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

const getCourseIdAsString = (course) => {
    if (!course) return '';
    if (course._id && typeof course._id.toString === 'function') {
        return course._id.toString();
    }
    return String(course._id || '');
};

const toPlainCourse = (course) => (course && course.toObject ? course.toObject() : course);

const findCourseById = async (id) => {
    if (mongoose.Types.ObjectId.isValid(id)) {
        return Course.findById(id);
    }
    return Course.collection.findOne({ _id: id });
};

const updateCourseById = async (id, update) => {
    if (mongoose.Types.ObjectId.isValid(id)) {
        return Course.findByIdAndUpdate(id, update, { new: true, runValidators: true });
    }

    await Course.collection.updateOne(
        { _id: id },
        { $set: update }
    );
    return Course.collection.findOne({ _id: id });
};

const deleteCourseById = async (id) => {
    if (mongoose.Types.ObjectId.isValid(id)) {
        return Course.findByIdAndDelete(id);
    }

    const existing = await Course.collection.findOne({ _id: id });
    if (!existing) return null;

    await Course.collection.deleteOne({ _id: id });
    return existing;
};

// Get all courses (with optional filters)
router.get('/', async (req, res) => {
    try {
        const { status, visibility, instructorId } = req.query;
        const filter = {};

        if (status) filter.status = status;
        if (visibility) filter.visibility = visibility;
        if (instructorId) filter.instructorId = instructorId;

        const courses = await Course.find(filter).sort({ createdAt: -1 });

        // Populate enrollment count for each course
        const coursesWithStats = await Promise.all(courses.map(async (course) => {
            const courseId = getCourseIdAsString(course);
            const enrollmentCount = await Enrollment.countDocuments({ courseId });
            const courseData = toPlainCourse(course);
            return { ...courseData, enrollmentCount };
        }));

        res.json({ success: true, data: coursesWithStats });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Instructor-only: get courses created by current instructor
router.get('/my', auth, authorize('instructor'), async (req, res) => {
    try {
        const instructorId = req.user._id.toString();
        const courses = await Course.find({ instructorId }).sort({ createdAt: -1 });

        const coursesWithStats = await Promise.all(courses.map(async (course) => {
            const courseId = getCourseIdAsString(course);
            const enrollmentCount = await Enrollment.countDocuments({ courseId });
            const courseData = toPlainCourse(course);
            return { ...courseData, enrollmentCount };
        }));

        res.json({ success: true, data: coursesWithStats });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get single course by ID
router.get('/:id', async (req, res) => {
    try {
        const course = await findCourseById(req.params.id);

        if (!course) {
            return res.status(404).json({ success: false, error: 'Course not found' });
        }

        const enrollmentCount = await Enrollment.countDocuments({ courseId: req.params.id });
        const courseData = toPlainCourse(course);

        res.json({ success: true, data: { ...courseData, enrollmentCount } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Increment course views
router.post('/:id/view', async (req, res) => {
    try {
        let course = null;
        if (mongoose.Types.ObjectId.isValid(req.params.id)) {
            course = await Course.findByIdAndUpdate(
                req.params.id,
                { $inc: { views: 1 } },
                { new: true }
            );
        } else {
            await Course.collection.updateOne(
                { _id: req.params.id },
                { $inc: { views: 1 } }
            );
            course = await Course.collection.findOne({ _id: req.params.id });
        }

        if (!course) {
            return res.status(404).json({ success: false, error: 'Course not found' });
        }

        res.json({ success: true, data: course });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get course rating summary
router.get('/:id/rating', async (req, res) => {
    try {
        const reviews = await Review.find({ courseId: req.params.id });

        if (reviews.length === 0) {
            return res.json({
                success: true,
                data: {
                    averageRating: 0,
                    totalReviews: 0,
                    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
                }
            });
        }

        const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
        const averageRating = Math.round((totalRating / reviews.length) * 10) / 10;

        const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        reviews.forEach(r => {
            distribution[r.rating] = (distribution[r.rating] || 0) + 1;
        });

        res.json({
            success: true,
            data: {
                averageRating,
                totalReviews: reviews.length,
                distribution
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Create course (instructor/admin only)
router.post('/', auth, authorize('instructor', 'admin'), async (req, res) => {
    try {
        const courseData = {
            ...req.body,
            instructorId: req.user._id.toString()
        };

        const course = new Course(courseData);
        await course.save();

        res.status(201).json({ success: true, data: course });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update course
router.put('/:id', auth, authorize('instructor', 'admin'), async (req, res) => {
    try {
        const existingCourse = await findCourseById(req.params.id);

        if (!existingCourse) {
            return res.status(404).json({ success: false, error: 'Course not found' });
        }

        const existingCourseData = toPlainCourse(existingCourse);
        const currentUserId = req.user._id.toString();
        if (req.user.role === 'instructor' && existingCourseData.instructorId !== currentUserId) {
            return res.status(403).json({ success: false, error: 'Access denied. You can only update your own courses.' });
        }

        const course = await updateCourseById(
            req.params.id,
            { ...req.body, updatedAt: new Date() }
        );

        res.json({ success: true, data: course });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Delete course
router.delete('/:id', auth, authorize('instructor', 'admin'), async (req, res) => {
    try {
        const existingCourse = await findCourseById(req.params.id);

        if (!existingCourse) {
            return res.status(404).json({ success: false, error: 'Course not found' });
        }

        const existingCourseData = toPlainCourse(existingCourse);
        const currentUserId = req.user._id.toString();
        if (req.user.role === 'instructor' && existingCourseData.instructorId !== currentUserId) {
            return res.status(403).json({ success: false, error: 'Access denied. You can only delete your own courses.' });
        }

        await deleteCourseById(req.params.id);

        await Lesson.deleteMany({ courseId: req.params.id });

        res.json({ success: true, message: 'Course deleted' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get course statistics
router.get('/:id/stats', async (req, res) => {
    try {
        const courseId = req.params.id;

        const enrollments = await Enrollment.find({ courseId });
        const reviews = await Review.find({ courseId });

        const stats = {
            courseId,
            totalParticipants: enrollments.length,
            yetToStart: enrollments.filter(e => e.status === 'not_started').length,
            inProgress: enrollments.filter(e => e.status === 'in_progress').length,
            completed: enrollments.filter(e => e.status === 'completed').length,
            averageProgress: enrollments.length
                ? enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length
                : 0,
            averageRating: reviews.length
                ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
                : 0
        };

        res.json({ success: true, data: stats });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
