import { app, db } from './firebase/config';
import { getAuth } from 'firebase/auth';

const auth = getAuth(app);

export { app, db, auth }; 