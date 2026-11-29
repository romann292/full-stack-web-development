import { Injectable, NotFoundException } from '@nestjs/common';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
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

@Injectable()
export class ProductService {
  private readonly dataFile = this.resolveDataFile();

  private resolveDataFile(): string {
    const candidates = [
      join(process.cwd(), 'backend', 'data', 'products.json'),
      join(process.cwd(), '..', 'backend', 'data', 'products.json'),
    ];
    const found = candidates.find(candidate => existsSync(candidate));
    if (!found) throw new Error('Unable to locate backend/data/products.json');
    return found;
  }

  private loadProducts(): Product[] {
    return JSON.parse(readFileSync(this.dataFile, 'utf8')) as Product[];
  }

  private saveProducts(products: Product[]): void {
    writeFileSync(this.dataFile, JSON.stringify(products, null, 2), 'utf8');
  }

  getAll(category?: string, search?: string): Product[] {
    let products = this.loadProducts();

    if (category) {
      products = products.filter(product => product.category.toLowerCase() === category.toLowerCase());
    }
    if (search) {
      const needle = search.toLowerCase();
      products = products.filter(product =>
        product.name.toLowerCase().includes(needle) ||
        product.description.toLowerCase().includes(needle) ||
        product.categoryLabel.toLowerCase().includes(needle),
      );
    }
    return products;
  }

  getById(id: number): Product {
    const product = this.loadProducts().find(item => item.id === id);
    if (!product) throw new NotFoundException(`Product with ID ${id} not found`);
    return product;
  }

  create(dto: CreateProductDto): Product {
    const products = this.loadProducts();
    const product: Product = {
      id: products.length ? Math.max(...products.map(item => item.id)) + 1 : 1,
      name: dto.name,
      category: dto.category,
      categoryLabel: dto.category,
      price: dto.price,
      oldPrice: dto.oldPrice ?? dto.price,
      discount: dto.discount,
      rating: dto.rating ?? 0,
      reviewsCount: dto.reviewsCount ?? 0,
      badge: dto.badge,
      badgeColor: dto.badgeColor,
      image: dto.image ?? 'https://placehold.co/700x500/1e293b/ffffff?text=NovaStore',
      description: dto.description,
      specs: dto.specs ?? [],
      inStock: dto.inStock ?? true,
    };
    products.push(product);
    this.saveProducts(products);
    return product;
  }

  update(id: number, dto: UpdateProductDto): Product {
    const products = this.loadProducts();
    const index = products.findIndex(item => item.id === id);
    if (index === -1) throw new NotFoundException(`Product with ID ${id} not found`);

    products[index] = { ...products[index], ...dto };
    if (dto.category) products[index].categoryLabel = dto.category;
    this.saveProducts(products);
    return products[index];
  }

  remove(id: number): void {
    const products = this.loadProducts();
    const index = products.findIndex(item => item.id === id);
    if (index === -1) throw new NotFoundException(`Product with ID ${id} not found`);
    products.splice(index, 1);
    this.saveProducts(products);
  }
}
