import type { PaginationParams } from '../../utils/pagination.js';
import { findTestimonials } from './testimonials.repository.js';

export function getTestimonials(options: PaginationParams) {
    return findTestimonials(options);
}
