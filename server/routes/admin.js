const express = require('express');
const mongoose = require('mongoose');
const { auth, authorize } = require('../middleware/auth');
const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Review = require('../models/Review');
const Lesson = require('../models/Lesson');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const UserPoints = require('../models/UserPoints');
const Payment = require('../models/Payment');

const router = express.Router();

router.use(auth);
router.use(authorize('admin'));

const ROLE_VALUES = ['admin', 'instructor', 'learner', 'guest'];

const mapCourseEnrollmentCounts = async (courseIds) => {
    if (!courseIds.length) return new Map();

    const enrollments = await Enrollment.find({ courseId: { $in: courseIds } })
        .select('courseId userId')
        .lean();

    const map = new Map();
    enrollments.forEach((enrollment) => {
        const key = enrollment.courseId?.toString();
        if (!key) return;

        const current = map.get(key) || { enrollmentCount: 0, studentIds: new Set() };
        current.enrollmentCount += 1;
        if (enrollment.userId) current.studentIds.add(enrollment.userId.toString());
        map.set(key, current);
    });

    return map;
};

router.get('/dashboard', async (req, res) => {
    try {
        const [totalCourses, totalUsers, totalInstructors, totalLearners] = await Promise.all([
            Course.countDocuments({}),
            User.countDocuments({}),
            User.countDocuments({ role: 'instructor' }),
            User.countDocuments({ role: 'learner' })
        ]);

        const courses = await Course.find({}).select('_id views averageRating totalReviews').lean();
        const courseIds = courses.map((course) => course._id.toString());

        const enrollmentStats = await mapCourseEnrollmentCounts(courseIds);
        const uniqueStudents = new Set();
        let totalViews = 0;
        let ratingWeight = 0;
        let totalReviews = 0;

        courses.forEach((course) => {
            const courseId = course._id.toString();
            const stats = enrollmentStats.get(courseId);

            totalViews += Number(course.views) || 0;
            totalReviews += Number(course.totalReviews) || 0;
            ratingWeight += (Number(course.averageRating) || 0) * (Number(course.totalReviews) || 0);

            if (stats?.studentIds) {
                stats.studentIds.forEach((studentId) => uniqueStudents.add(studentId));
            }
        });

        const averageRating = totalReviews > 0 ? ratingWeight / totalReviews : 0;

        res.json({
            success: true,
            data: {
                totalCourses,
                totalUsers,
                totalInstructors,
                totalLearners,
                totalStudents: uniqueStudents.size,
                totalViews,
                averageRating
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/courses', async (req, res) => {
    try {
        const courses = await Course.find({}).sort({ createdAt: -1 }).lean();
        const courseIds = courses.map((course) => course._id.toString());
        const enrollmentStats = await mapCourseEnrollmentCounts(courseIds);

        const instructorIds = [...new Set(courses.map((course) => course.instructorId).filter(Boolean))];
        const validInstructorObjectIds = instructorIds.filter((id) => mongoose.Types.ObjectId.isValid(id));

        const instructors = validInstructorObjectIds.length > 0
            ? await User.find({ _id: { $in: validInstructorObjectIds } })
                .select('_id name email role')
                .lean()
            : [];
        const instructorMap = new Map(instructors.map((user) => [user._id.toString(), user]));

        const data = courses.map((course) => {
            const courseId = course._id.toString();
            const stats = enrollmentStats.get(courseId);
            const instructor = instructorMap.get(course.instructorId);
            return {
                ...course,
                enrollmentCount: stats?.enrollmentCount || 0,
                instructor: instructor
                    ? {
                        _id: instructor._id,
                        name: instructor.name,
                        email: instructor.email,
                        role: instructor.role
                    }
                    : null
            };
        });

        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/users', async (req, res) => {
    try {
        const { role, search } = req.query;
        const filter = {};

        if (role && ROLE_VALUES.includes(role)) {
            filter.role = role;
        }

        if (search && typeof search === 'string') {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        const users = await User.find(filter).select('-password').sort({ createdAt: -1 }).lean();
        const userIds = users.map((user) => user._id.toString());

        const [courses, enrollments] = await Promise.all([
            Course.find({ instructorId: { $in: userIds } }).select('_id instructorId').lean(),
            Enrollment.find({ userId: { $in: userIds } }).select('_id userId').lean()
        ]);

        const instructorCourseCount = new Map();
        courses.forEach((course) => {
            const key = course.instructorId?.toString();
            if (!key) return;
            instructorCourseCount.set(key, (instructorCourseCount.get(key) || 0) + 1);
        });

        const learnerEnrollmentCount = new Map();
        enrollments.forEach((enrollment) => {
            const key = enrollment.userId?.toString();
            if (!key) return;
            learnerEnrollmentCount.set(key, (learnerEnrollmentCount.get(key) || 0) + 1);
        });

        const data = users.map((user) => {
            const userId = user._id.toString();
            return {
                ...user,
                courseCount: instructorCourseCount.get(userId) || 0,
                enrollmentCount: learnerEnrollmentCount.get(userId) || 0
            };
        });

        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/instructors', async (req, res) => {
    try {
        const instructors = await User.find({ role: 'instructor' })
            .select('_id name email role createdAt')
            .sort({ createdAt: -1 })
            .lean();

        const instructorIds = instructors.map((instructor) => instructor._id.toString());
        const courses = await Course.find({ instructorId: { $in: instructorIds } })
            .select('_id instructorId')
            .lean();

        const coursesByInstructor = new Map();
        courses.forEach((course) => {
            const key = course.instructorId?.toString();
            if (!key) return;

            const current = coursesByInstructor.get(key) || [];
            current.push(course._id.toString());
            coursesByInstructor.set(key, current);
        });

        const allCourseIds = courses.map((course) => course._id.toString());
        const enrollmentStats = await mapCourseEnrollmentCounts(allCourseIds);

        const data = instructors.map((instructor) => {
            const instructorId = instructor._id.toString();
            const instructorCourseIds = coursesByInstructor.get(instructorId) || [];
            const uniqueStudents = new Set();
            let totalEnrollments = 0;

            instructorCourseIds.forEach((courseId) => {
                const stats = enrollmentStats.get(courseId);
                if (!stats) return;
                totalEnrollments += stats.enrollmentCount;
                stats.studentIds.forEach((studentId) => uniqueStudents.add(studentId));
            });

            return {
                ...instructor,
                courseCount: instructorCourseIds.length,
                totalEnrollments,
                uniqueStudents: uniqueStudents.size
            };
        });

        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.patch('/users/:id/role', async (req, res) => {
    try {
        const { role } = req.body;
        const targetUserId = req.params.id;

        if (!ROLE_VALUES.includes(role)) {
            return res.status(400).json({ success: false, error: 'Invalid role provided' });
        }

        if (targetUserId === req.user._id.toString()) {
            return res.status(400).json({ success: false, error: 'You cannot change your own role' });
        }

        const user = await User.findByIdAndUpdate(
            targetUserId,
            { role, updatedAt: new Date() },
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        res.json({ success: true, data: user });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.delete('/users/:id', async (req, res) => {
    try {
        const targetUserId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({ success: false, error: 'Invalid user ID' });
        }

        if (targetUserId === req.user._id.toString()) {
            return res.status(400).json({ success: false, error: 'You cannot delete your own account' });
        }

        const user = await User.findById(targetUserId);
        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        const userIdAsString = targetUserId.toString();

        await Promise.all([
            Enrollment.deleteMany({ userId: userIdAsString }),
            Review.deleteMany({ userId: userIdAsString }),
            QuizAttempt.deleteMany({ userId: userIdAsString }),
            UserPoints.deleteMany({ userId: userIdAsString }),
            Payment.deleteMany({ userId: targetUserId })
        ]);

        if (user.role === 'instructor') {
            const instructorCourses = await Course.find({ instructorId: userIdAsString }).select('_id').lean();
            const courseIds = instructorCourses.map((course) => course._id.toString());

            if (courseIds.length > 0) {
                await Promise.all([
                    Lesson.deleteMany({ courseId: { $in: courseIds } }),
                    Quiz.deleteMany({ courseId: { $in: courseIds } }),
                    Enrollment.deleteMany({ courseId: { $in: courseIds } }),
                    Review.deleteMany({ courseId: { $in: courseIds } }),
                    Payment.deleteMany({ courseId: { $in: courseIds } }),
                    Course.deleteMany({ _id: { $in: courseIds } })
                ]);
            }
        }

        await User.findByIdAndDelete(targetUserId);

        res.json({ success: true, message: 'User deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
