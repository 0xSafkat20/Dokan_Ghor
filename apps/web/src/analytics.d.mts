type Expense={id:string,day:string,description:string,amount:number}
export function mountReports(root:HTMLElement,load:(start:string,end:string)=>Promise<unknown>,save:(expense:Expense)=>Promise<unknown>,cancel:(id:string,reason:string)=>Promise<unknown>):void
