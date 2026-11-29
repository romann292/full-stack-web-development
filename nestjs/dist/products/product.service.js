"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductService = void 0;
const common_1 = require("@nestjs/common");
const fs_1 = require("fs");
const path_1 = require("path");
let ProductService = class ProductService {
    dataFile = this.resolveDataFile();
    resolveDataFile() {
        const candidates = [
            (0, path_1.join)(process.cwd(), 'backend', 'data', 'products.json'),
            (0, path_1.join)(process.cwd(), '..', 'backend', 'data', 'products.json'),
        ];
        const found = candidates.find(candidate => (0, fs_1.existsSync)(candidate));
        if (!found)
            throw new Error('Unable to locate backend/data/products.json');
        return found;
    }
    loadProducts() {
        return JSON.parse((0, fs_1.readFileSync)(this.dataFile, 'utf8'));
    }
    saveProducts(products) {
        (0, fs_1.writeFileSync)(this.dataFile, JSON.stringify(products, null, 2), 'utf8');
    }
    getAll(category, search) {
        let products = this.loadProducts();
        if (category) {
            products = products.filter(product => product.category.toLowerCase() === category.toLowerCase());
        }
        if (search) {
            const needle = search.toLowerCase();
            products = products.filter(product => product.name.toLowerCase().includes(needle) ||
                product.description.toLowerCase().includes(needle) ||
                product.categoryLabel.toLowerCase().includes(needle));
        }
        return products;
    }
    getById(id) {
        const product = this.loadProducts().find(item => item.id === id);
        if (!product)
            throw new common_1.NotFoundException(`Product with ID ${id} not found`);
        return product;
    }
    create(dto) {
        const products = this.loadProducts();
        const product = {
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
    update(id, dto) {
        const products = this.loadProducts();
        const index = products.findIndex(item => item.id === id);
        if (index === -1)
            throw new common_1.NotFoundException(`Product with ID ${id} not found`);
        products[index] = { ...products[index], ...dto };
        if (dto.category)
            products[index].categoryLabel = dto.category;
        this.saveProducts(products);
        return products[index];
    }
    remove(id) {
        const products = this.loadProducts();
        const index = products.findIndex(item => item.id === id);
        if (index === -1)
            throw new common_1.NotFoundException(`Product with ID ${id} not found`);
        products.splice(index, 1);
        this.saveProducts(products);
    }
};
exports.ProductService = ProductService;
exports.ProductService = ProductService = __decorate([
    (0, common_1.Injectable)()
], ProductService);
//# sourceMappingURL=product.service.js.map