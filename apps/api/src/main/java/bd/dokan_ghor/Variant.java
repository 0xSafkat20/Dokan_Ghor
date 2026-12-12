package bd.dokan_ghor;

import jakarta.persistence.*;
import org.springframework.data.jpa.repository.JpaRepository;

@Entity
@Table(name="variants")
class Variant {
    @Id String sku;
    String name;
    String category;
    long price;
    @Column(name="reorder_level") int reorderLevel;

    protected Variant() {}
}

interface Variants extends JpaRepository<Variant,String> {}
