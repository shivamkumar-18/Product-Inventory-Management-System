package com.dimple.inventory.controller;

import com.dimple.inventory.model.Product;
import com.dimple.inventory.repository.ProductRepository;
import com.dimple.inventory.repository.CategoryRepository;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/products")
public class ProductController {
    private final ProductRepository repo;
    private final CategoryRepository categoryRepo;

    public ProductController(ProductRepository repo, CategoryRepository categoryRepo) {
        this.repo = repo;
        this.categoryRepo = categoryRepo;
    }

    @GetMapping
    public List<Product> all() { return repo.findAll(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Product create(@Valid @RequestBody Product item) {
        item.setId(null);
        attachCategory(item);
        return repo.save(item);
    }

    @PutMapping("/{id}")
    public Product update(@PathVariable Long id, @Valid @RequestBody Product item) {
        ensureExists(id);
        item.setId(id);
        attachCategory(item);
        return repo.save(item);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        ensureExists(id);
        repo.deleteById(id);
    }

    private void ensureExists(Long id) {
        if (!repo.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Record not found");
    }

    private void attachCategory(Product item) {
        Long id = item.getCategory().getId();
        item.setCategory(categoryRepo.findById(id == null ? -1L : id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category not found")));
    }
}
