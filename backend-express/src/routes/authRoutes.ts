import { Router } from 'express';
import { register, login } from '../controllers/authController';
import multer from 'multer';

const router = Router();
const upload = multer(); // For multipart/form-data

router.post('/register', register);
router.post('/login', upload.none(), login); // Using none() because it's usually x-www-form-urlencoded or multipart but no files

export default router;
