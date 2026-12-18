import javax.tools.ToolProvider;
class Compile{public static void main(String[] a){System.exit(ToolProvider.getSystemJavaCompiler().run(null,null,null,"-source","11","-target","11","-d","vendor","vendor/Validator.java"));}}
