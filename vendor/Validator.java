import java.io.*;
import java.net.URI;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import javax.xml.XMLConstants;
import javax.xml.parsers.SAXParserFactory;
import javax.xml.transform.sax.SAXSource;
import javax.xml.transform.stream.StreamSource;
import javax.xml.validation.SchemaFactory;
import org.w3c.dom.ls.*;
import org.w3c.dom.bootstrap.DOMImplementationRegistry;
import org.xml.sax.*;
/* JAXP. O documento chega pela entrada padrão. Apenas esquemas locais sob a raiz. */
public class Validator {
  static Path root;
  static int count;
  static Path checked(Path p) throws IOException {
    Path real=p.toRealPath();
    if(!real.startsWith(root)||!real.toString().toLowerCase().endsWith(".xsd")||Files.size(real)>16000000||++count>256)throw new IOException();
    return real;
  }
  public static void main(String[] args) {
    boolean validating=false;
    try{
      root=Path.of(args[0]).toRealPath();
      Path entry=checked(Path.of(args[1]));
      SchemaFactory factory=SchemaFactory.newInstance(XMLConstants.W3C_XML_SCHEMA_NS_URI);
      factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING,true);
      factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl",true);
      factory.setProperty(XMLConstants.ACCESS_EXTERNAL_DTD,"");
      factory.setProperty(XMLConstants.ACCESS_EXTERNAL_SCHEMA,"");
      DOMImplementationLS ls=(DOMImplementationLS) DOMImplementationRegistry.newInstance().getDOMImplementation("LS");
      factory.setResourceResolver((type,ns,pub,sys,base)->{
        try {
          if(sys==null||base==null||!XMLConstants.W3C_XML_SCHEMA_NS_URI.equals(type))throw new IOException();
          URI u=URI.create(base).resolve(sys);
          if(!"file".equals(u.getScheme())||u.getAuthority()!=null)throw new IOException();
          Path path=checked(Path.of(u));
          LSInput input=ls.createLSInput();
          input.setByteStream(new ByteArrayInputStream(Files.readAllBytes(path)));
          input.setSystemId(path.toUri().toString());
          return input;
        }catch(Exception ex){throw new IllegalArgumentException("Dependência XSD bloqueada ou ausente.");}
      });
      var schema=factory.newSchema(new StreamSource(entry.toFile()));
      var validator=schema.newValidator();
      validator.setProperty(XMLConstants.ACCESS_EXTERNAL_DTD,"");
      validator.setProperty(XMLConstants.ACCESS_EXTERNAL_SCHEMA,"");
      SAXParserFactory readers=SAXParserFactory.newInstance();
      readers.setNamespaceAware(true);
      readers.setXIncludeAware(false);
      readers.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING,true);
      readers.setFeature("http://apache.org/xml/features/disallow-doctype-decl",true);
      readers.setFeature("http://xml.org/sax/features/external-general-entities",false);
      readers.setFeature("http://xml.org/sax/features/external-parameter-entities",false);
      XMLReader reader=readers.newSAXParser().getXMLReader();
      validating=true;
      validator.validate(new SAXSource(reader,new InputSource(new InputStreamReader(System.in,StandardCharsets.UTF_8))));
      System.out.println("OK");
    } catch(SAXParseException ex){
      if(!validating){System.out.println("SCHEMA");return;}
      String m=ex.getMessage();
      int colon=m.indexOf(':');
      String code=colon>0?m.substring(0,colon):"XML";
      if(!code.matches("[A-Za-z0-9._-]{1,90}"))code="XML";
      System.out.println("INVALID "+ex.getLineNumber()+" "+ex.getColumnNumber()+" "+code);
    } catch(Exception ex){ System.out.println("SCHEMA"); }
  }
}
