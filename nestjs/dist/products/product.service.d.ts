import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
export interface Product {
    id: number;
    name: string;
    category: string;
    categoryLabel: string;
    price: number;
    oldPrice?: number;
    discount?: string;
    rating: number;
    reviewsCount: number;
    badge?: string;
    badgeColor?: string;
    image: string;
    description: string;
    specs: string[];
    inStock: boolean;
}
export declare class ProductService {
    private readonly dataFile;
    private resolveDataFile;
    private loadProducts;
    private saveProducts;
    getAll(category?: string, search?: string): Product[];
    getById(id: number): Product;
    create(dto: CreateProductDto): Product;
    update(id: number, dto: UpdateProductDto): Product;
    remove(id: number): void;
}
