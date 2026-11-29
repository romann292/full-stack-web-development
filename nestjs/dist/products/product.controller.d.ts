import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductService } from './product.service';
import { Response } from 'express';
export declare class ProductController {
    private readonly productService;
    constructor(productService: ProductService);
    getAll(res: Response, category?: string, search?: string): Promise<Response<any, Record<string, any>>>;
    getById(res: Response, id: number): Promise<Response<any, Record<string, any>>>;
    create(res: Response, dto: CreateProductDto): Promise<Response<any, Record<string, any>>>;
    update(res: Response, id: number, dto: UpdateProductDto): Promise<Response<any, Record<string, any>>>;
    remove(res: Response, id: number): Promise<void>;
}
