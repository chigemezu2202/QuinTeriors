import type { PaginationParams } from '../../utils/pagination.js';
import { findPortfolio } from './portfolio.repository.js';

export function getPortfolio(options: PaginationParams) {
    return findPortfolio(options);
}
