package bd.dokan_ghor;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.io.*;
import java.util.*;
import javax.imageio.ImageIO;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

record Clothing(@NotNull @Size(max=24) String size, @NotNull @Size(max=48) String colour,
                @Size(max=550000) String photo) {}

@RestController
@RequestMapping("/api/v1")
class ProductDetails {
    private final JdbcTemplate db;
    ProductDetails(JdbcTemplate db){this.db=db;}

    @GetMapping(value="/store/photo/{sku}",produces="image/jpeg")
    byte[] published(@PathVariable String sku){return image(sku,true);}

    @GetMapping(value="/stock/photo/{sku}",produces="image/jpeg")
    byte[] internal(@PathVariable String sku){return image(sku,false);}

    private byte[] image(String sku,boolean publicOnly){
        return db.query("SELECT photo FROM variants WHERE sku=? AND (published OR NOT ?) AND photo IS NOT NULL",
            (rs,n)->rs.getBytes(1),sku,publicOnly).stream().findFirst()
            .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PutMapping("/team/products/{sku}")
    Map<String,Boolean> save(@PathVariable String sku,@Valid @RequestBody Clothing form){
        byte[] photo=form.photo()==null || form.photo().isEmpty()?null:jpeg(form.photo());
        if(db.update("""
            UPDATE variants SET garment_size=?,colour=?,photo=CASE WHEN ? THEN photo ELSE ? END
            WHERE sku=?
            """,form.size().strip(),form.colour().strip(),form.photo()==null,photo,sku)!=1)
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return Map.of("saved",true);
    }

    // Re-encode a bounded JPEG so uploaded metadata is never served to customers.
    private static byte[] jpeg(String encoded){
        var reader=ImageIO.getImageReadersByFormatName("JPEG").next();
        try(var input=new javax.imageio.stream.MemoryCacheImageInputStream(
                new ByteArrayInputStream(Base64.getDecoder().decode(encoded)))){
            reader.setInput(input);
            if(reader.getWidth(0)>1200 || reader.getHeight(0)>1200)throw new IOException();
            var out=new ByteArrayOutputStream();
            if(!ImageIO.write(reader.read(0),"jpeg",out))throw new IOException();
            return out.toByteArray();
        }catch(IOException|IllegalArgumentException ex){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }finally{reader.dispose();}
    }
}
