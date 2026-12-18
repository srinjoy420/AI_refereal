import {PDFParse} from "pdf-parse"
import mammoth from "mammoth"

export const extractResumeText=async(file)=>{
    if(!file || !file.buffer){
        throw new Error("There no file found")
    }
    const {buffer, mimetype}=file
    let extractedText=""
    try {
        if(mimetype==="application/pdf"){
            const parser=new PDFParse({
                data:buffer
            })
            try {
                const result=await parser.getText()
                extractedText=result.text
            } catch (error) {
                throw new Error("The pdf extraction failed")
            }
            finally{
                await parser.destroy()
            }
        }
        else if(mimetype==="application/vnd.openxmlformats-officedocument.wordprocessingml.document"){
            const result=await mammoth.extractRawText({
                buffer
            })
            extractedText=result.value
        }
        else{
            throw new error("the extesnion is on something else ")
        }
        extractedText = extractedText
            .replace(/\r/g, "")
            .replace(/[ \t]+/g, " ")
            .replace(/\n{3,}/g, "\n\n")
            .trim();
        if(!extractedText){
            throw new Error("Your resume dont get Anything may scanned or image base ")
        }
        return extractedText

    } catch (error) {
        console.error("Resume extraction error:", error.message);
        throw error;
        
    }
}