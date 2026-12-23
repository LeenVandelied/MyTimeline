package com.matimeline.eventmanager.infrastructure.entities;

import jakarta.persistence.*;
import org.hibernate.annotations.SQLRestriction;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonManagedReference;

@Entity
@Table(name = "products")
@EntityListeners(AuditingEntityListener.class)
// BR-PRO-006/BR-PRO-007 : soft delete. Archived products are hidden from every
// Hibernate-generated read (findAll/findById, associations). The listing
// (getProductsByUser -> findByUserId) and getProductById/archiveById lookups
// (findById) therefore never surface archived rows. Reference GET events endpoint
// resolves the product via findById first, so archived products' events are 404.
@SQLRestriction("archived = false")
public class ProductEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    private String name;

    @Column(nullable = false)
    private boolean archived = false;

    private String color;

    @ManyToOne
    @JoinColumn(name = "category_id", nullable = false)
    private CategoryEntity category;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private UserEntity user;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private List<EventEntity> events = new ArrayList<>();

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Version
    @Column(nullable = false)
    private Integer version;

    public UUID getId() {
        return id;
    }
    
    public String getName() {
        return name;
    }
    
    public CategoryEntity getCategory() {
        return category;
    }
    
    public UserEntity getUser() {
        return user;
    }
    
    public List<EventEntity> getEvents() {
        return events;
    }
    
    public boolean hasEvents() {
        return !events.isEmpty();
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
    public void setName(String name) {
        this.name = name;
    }

    public boolean isArchived() {
        return archived;
    }

    public void setArchived(boolean archived) {
        this.archived = archived;
    }

    public String getColor() {
        return color;
    }

    public void setColor(String color) {
        this.color = color;
    }

    public void setCategory(CategoryEntity category) {
        this.category = category;
    }
    
    public void setUser(UserEntity user) {
        this.user = user;
    }
    
    public void setEvents(List<EventEntity> events) {
        this.events = events;
    }

    public void addEvent(EventEntity event) {
        this.events.add(event);
    }
    
    public void removeEvent(EventEntity event) {
        this.events.remove(event);
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public Integer getVersion() {
        return version;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        ProductEntity that = (ProductEntity) o;
        return id != null && Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}