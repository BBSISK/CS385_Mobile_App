import { beforeEach } from '@jest/globals';
import { mockBackend } from './src/backend/mock';

// Every test starts with the demo data and the demo student signed in.
beforeEach(() => mockBackend.reset());
